use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc, Mutex, OnceLock};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, WindowEvent};

static ALLOW_CLOSE: AtomicBool = AtomicBool::new(false);

struct SerialSession {
    active: Arc<AtomicBool>,
    tx: mpsc::Sender<Vec<u8>>,
}

static SERIAL_SESSIONS: OnceLock<Mutex<HashMap<String, SerialSession>>> = OnceLock::new();

fn serial_sessions() -> &'static Mutex<HashMap<String, SerialSession>> {
    SERIAL_SESSIONS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn strip_ansi(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut chars = input.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\x1b' {
            if chars.peek() == Some(&'[') {
                chars.next();
                while let Some(&nc) = chars.peek() {
                    chars.next();
                    if nc.is_ascii_alphabetic() {
                        break;
                    }
                }
            }
        } else {
            out.push(c);
        }
    }
    out
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SerialPortInfo {
    pub port: String,
    pub description: String,
    pub is_bluetooth: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentProjectEntry {
    pub name: String,
    pub folder_path: String,
    pub board_label: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateProjectResult {
    pub folder_path: String,
    pub entry: RecentProjectEntry,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenProjectResult {
    pub folder_path: String,
    pub board_label: String,
    pub project: Value,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveProjectResult {
    pub ok: bool,
    pub saved_at: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GerberExportResult {
    pub gerber_dir: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PdfExportResult {
    pub saved: bool,
    pub file_path: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub has_update: bool,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub release_name: Option<String>,
    pub release_url: Option<String>,
    pub download_url: Option<String>,
    pub notes: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallUpdateResult {
    pub ok: bool,
    pub opened_browser: Option<bool>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct UpdateProgress {
    percent: u8,
    status: String,
}

fn now_iso() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("{}", secs)
}

fn sanitize_name(name: &str) -> String {
    let cleaned: String = name
        .trim()
        .chars()
        .map(|c| {
            if matches!(c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') {
                '_'
            } else {
                c
            }
        })
        .collect();
    if cleaned.is_empty() {
        "WireCAD_Project".to_string()
    } else {
        cleaned
    }
}

fn recent_file_path(app: &AppHandle) -> PathBuf {
    let base = app
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("wirecad"));
    let _ = fs::create_dir_all(&base);
    base.join("recent-projects.json")
}

fn read_recent(app: &AppHandle) -> Vec<RecentProjectEntry> {
    let p = recent_file_path(app);
    if !p.exists() {
        return Vec::new();
    }
    fs::read_to_string(p)
        .ok()
        .and_then(|s| serde_json::from_str::<Vec<RecentProjectEntry>>(&s).ok())
        .unwrap_or_default()
}

fn write_recent(app: &AppHandle, list: &[RecentProjectEntry]) {
    let p = recent_file_path(app);
    let trimmed: Vec<_> = list.iter().take(20).cloned().collect();
    if let Ok(json) = serde_json::to_string_pretty(&trimmed) {
        let _ = fs::write(p, json);
    }
}

fn upsert_recent(app: &AppHandle, entry: RecentProjectEntry) {
    let mut list = read_recent(app);
    list.retain(|r| r.folder_path != entry.folder_path);
    list.insert(0, entry);
    write_recent(app, &list);
}

fn write_project_bundle(folder_path: &Path, project: &Value, board_label: &str) -> Result<(), String> {
    fs::create_dir_all(folder_path).map_err(|e| e.to_string())?;
    let firmware_dir = folder_path.join("firmware");
    fs::create_dir_all(&firmware_dir).map_err(|e| e.to_string())?;

    let mut proj_json = serde_json::to_string_pretty(project).map_err(|e| e.to_string())?;
    proj_json.push('\n');
    fs::write(folder_path.join("project.wirecad.json"), proj_json).map_err(|e| e.to_string())?;

    if let Some(files) = project.get("files").and_then(|v| v.as_array()) {
        for f in files {
            if let (Some(name), Some(content)) = (
                f.get("name").and_then(|v| v.as_str()),
                f.get("content").and_then(|v| v.as_str()),
            ) {
                let safe = sanitize_name(name);
                let _ = fs::write(firmware_dir.join(safe), content);
            }
        }
    }

    let meta = serde_json::json!({
        "name": project.get("name").and_then(|v| v.as_str()).unwrap_or("WireCAD Project"),
        "boardLabel": board_label,
        "updatedAt": now_iso(),
    });
    fs::write(
        folder_path.join(".wirecad-meta.json"),
        serde_json::to_string_pretty(&meta).unwrap_or_default(),
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn compare_semver(a: &str, b: &str) -> i32 {
    let parse = |s: &str| -> Vec<i32> {
        s.trim_start_matches(['v', 'V'])
            .split('-')
            .next()
            .unwrap_or("0")
            .split('.')
            .map(|p| p.parse::<i32>().unwrap_or(0))
            .collect()
    };
    let pa = parse(a);
    let pb = parse(b);
    let len = pa.len().max(pb.len());
    for i in 0..len {
        let va = *pa.get(i).unwrap_or(&0);
        let vb = *pb.get(i).unwrap_or(&0);
        if va > vb {
            return 1;
        }
        if va < vb {
            return -1;
        }
    }
    0
}

#[tauri::command]
fn cad_get_default_projects_dir(app: AppHandle) -> String {
    let docs = app
        .path()
        .document_dir()
        .unwrap_or_else(|_| std::env::temp_dir());
    let dir = docs.join("WireCAD Projects");
    let _ = fs::create_dir_all(&dir);
    dir.to_string_lossy().to_string()
}

#[tauri::command]
fn cad_pick_directory() -> Option<String> {
    rfd::FileDialog::new()
        .pick_folder()
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
fn cad_create_project_folder(
    app: AppHandle,
    base_dir: String,
    name: String,
    project: Value,
    board_label: String,
) -> Result<CreateProjectResult, String> {
    let safe_name = sanitize_name(&name);
    let mut folder = PathBuf::from(&base_dir).join(&safe_name);
    if folder.exists() {
        let ts = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs() % 10000)
            .unwrap_or(1);
        folder = PathBuf::from(&base_dir).join(format!("{}_{}", safe_name, ts));
    }
    write_project_bundle(&folder, &project, &board_label)?;
    let entry = RecentProjectEntry {
        name: project
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or(&safe_name)
            .to_string(),
        folder_path: folder.to_string_lossy().to_string(),
        board_label,
        updated_at: now_iso(),
    };
    upsert_recent(&app, entry.clone());
    Ok(CreateProjectResult {
        folder_path: entry.folder_path.clone(),
        entry,
    })
}

#[tauri::command]
fn cad_open_project_folder(app: AppHandle, folder_path: Option<String>) -> Result<Option<OpenProjectResult>, String> {
    let target = match folder_path {
        Some(p) if !p.trim().is_empty() => PathBuf::from(p),
        _ => match rfd::FileDialog::new().pick_folder() {
            Some(p) => p,
            None => return Ok(None),
        },
    };

    let proj_file = if target.join("project.wirecad.json").exists() {
        target.join("project.wirecad.json")
    } else if target.join("project.volcad.json").exists() {
        target.join("project.volcad.json")
    } else if target.join("project.circuitforge.json").exists() {
        target.join("project.circuitforge.json")
    } else {
        return Err("Selected folder does not contain a WireCAD project file.".to_string());
    };

    let raw = fs::read_to_string(&proj_file).map_err(|e| e.to_string())?;
    let project: Value = serde_json::from_str(&raw).map_err(|e| e.to_string())?;

    let mut board_label = "Custom".to_string();
    if let Ok(meta_raw) = fs::read_to_string(target.join(".wirecad-meta.json")) {
        if let Ok(meta) = serde_json::from_str::<Value>(&meta_raw) {
            if let Some(lbl) = meta.get("boardLabel").and_then(|v| v.as_str()) {
                board_label = lbl.to_string();
            }
        }
    }

    let entry = RecentProjectEntry {
        name: project
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("WireCAD Project")
            .to_string(),
        folder_path: target.to_string_lossy().to_string(),
        board_label: board_label.clone(),
        updated_at: now_iso(),
    };
    upsert_recent(&app, entry);

    Ok(Some(OpenProjectResult {
        folder_path: target.to_string_lossy().to_string(),
        board_label,
        project,
    }))
}

#[tauri::command]
fn cad_save_project_to_folder(
    app: AppHandle,
    folder_path: String,
    project: Value,
    board_label: String,
) -> Result<SaveProjectResult, String> {
    let target = PathBuf::from(&folder_path);
    write_project_bundle(&target, &project, &board_label)?;
    let ts = now_iso();
    upsert_recent(
        &app,
        RecentProjectEntry {
            name: project
                .get("name")
                .and_then(|v| v.as_str())
                .unwrap_or("WireCAD Project")
                .to_string(),
            folder_path,
            board_label,
            updated_at: ts.clone(),
        },
    );
    Ok(SaveProjectResult {
        ok: true,
        saved_at: ts,
    })
}

#[tauri::command]
fn cad_export_gerbers_to_folder(folder_path: String, bundle: Value) -> Result<GerberExportResult, String> {
    let gerber_dir = PathBuf::from(&folder_path).join("gerbers");
    fs::create_dir_all(&gerber_dir).map_err(|e| e.to_string())?;
    let files = [
        ("F.Cu.gtl", "topCopper"),
        ("B.Cu.gbl", "bottomCopper"),
        ("F.Mask.gts", "topMask"),
        ("F.SilkS.gto", "topSilk"),
        ("Edge.Cuts.gm1", "outline"),
        ("drill.drl", "drill"),
        ("README.txt", "readme"),
    ];
    for (fname, key) in files {
        if let Some(content) = bundle.get(key).and_then(|v| v.as_str()) {
            fs::write(gerber_dir.join(fname), content).map_err(|e| e.to_string())?;
        }
    }
    Ok(GerberExportResult {
        gerber_dir: gerber_dir.to_string_lossy().to_string(),
    })
}

#[tauri::command]
fn cad_export_project_pdf(html: String, default_file_name: String) -> Result<PdfExportResult, String> {
    let save_path = rfd::FileDialog::new()
        .add_filter("PDF Document", &["pdf"])
        .set_file_name(&default_file_name)
        .save_file();

    let Some(out_pdf) = save_path else {
        return Ok(PdfExportResult {
            saved: false,
            file_path: None,
        });
    };

    let tmp_html = std::env::temp_dir().join(format!("wirecad-export-{}.html", now_iso()));
    fs::write(&tmp_html, html).map_err(|e| e.to_string())?;

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let browser_candidates = [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        ];
        let profile_dir = std::env::temp_dir().join(format!("wirecad-pdf-prof-{}", now_iso()));
        let file_url = format!(
            "file:///{}",
            tmp_html.to_string_lossy().replace('\\', "/")
        );

        for bin in browser_candidates.iter().filter(|p| Path::new(p).exists()) {
            let status = Command::new(bin)
                .creation_flags(CREATE_NO_WINDOW)
                .args([
                    "--headless=new",
                    "--disable-gpu",
                    "--no-first-run",
                    "--no-default-browser-check",
                    "--allow-file-access-from-files",
                    "--no-pdf-header-footer",
                    &format!("--user-data-dir={}", profile_dir.to_string_lossy()),
                    &format!("--print-to-pdf={}", out_pdf.to_string_lossy()),
                    &file_url,
                ])
                .status();

            if status.map(|s| s.success()).unwrap_or(false) && out_pdf.exists() {
                let _ = fs::remove_file(&tmp_html);
                let _ = fs::remove_dir_all(&profile_dir);
                return Ok(PdfExportResult {
                    saved: true,
                    file_path: Some(out_pdf.to_string_lossy().to_string()),
                });
            }
        }

        let _ = fs::remove_dir_all(&profile_dir);
        let _ = Command::new("cmd")
            .creation_flags(CREATE_NO_WINDOW)
            .args(["/C", "start", "", &tmp_html.to_string_lossy()])
            .spawn();
        return Ok(PdfExportResult {
            saved: true,
            file_path: Some(tmp_html.to_string_lossy().to_string()),
        });
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = Command::new("open").arg(&tmp_html).spawn();
    }

    Ok(PdfExportResult {
        saved: true,
        file_path: Some(out_pdf.to_string_lossy().to_string()),
    })
}

#[tauri::command]
fn cad_get_recent_projects(app: AppHandle) -> Vec<RecentProjectEntry> {
    read_recent(&app)
}

#[tauri::command]
fn cad_remove_recent_project(app: AppHandle, folder_path: String) -> Vec<RecentProjectEntry> {
    let mut list = read_recent(&app);
    list.retain(|r| r.folder_path != folder_path);
    write_recent(&app, &list);
    list
}

#[tauri::command]
fn cad_show_item_in_folder(target_path: String) {
    #[cfg(target_os = "windows")]
    {
        let _ = Command::new("explorer")
            .args(["/select,", &target_path])
            .spawn();
    }
    #[cfg(target_os = "macos")]
    {
        let _ = Command::new("open").args(["-R", &target_path]).spawn();
    }
    #[cfg(target_os = "linux")]
    {
        let _ = Command::new("xdg-open").arg(&target_path).spawn();
    }
}

#[tauri::command]
fn cad_open_external(url: String) {
    #[cfg(target_os = "windows")]
    {
        let _ = Command::new("cmd").args(["/C", "start", "", &url]).spawn();
    }
    #[cfg(target_os = "macos")]
    {
        let _ = Command::new("open").arg(&url).spawn();
    }
    #[cfg(target_os = "linux")]
    {
        let _ = Command::new("xdg-open").arg(&url).spawn();
    }
}

#[tauri::command]
fn cad_check_for_updates(app: AppHandle, repo_slug: String) -> UpdateCheckResult {
    let current = app.package_info().version.to_string();
    let slug = if repo_slug.trim().is_empty() {
        "armoredglock/WireCAD".to_string()
    } else {
        repo_slug.trim().to_string()
    };

    let api_url = format!("https://api.github.com/repos/{}/releases/latest", slug);
    let mut resp = ureq::get(&api_url)
        .set("User-Agent", "WireCAD-Updater")
        .set("Accept", "application/vnd.github+json")
        .call();

    if matches!(&resp, Err(ureq::Error::Status(404, _))) && slug.eq_ignore_ascii_case("armoredglock/WireCAD") {
        resp = ureq::get("https://api.github.com/repos/armoredglock/VolCAD/releases/latest")
            .set("User-Agent", "WireCAD-Updater")
            .set("Accept", "application/vnd.github+json")
            .call();
    }

    match resp {
        Ok(r) => {
            if let Ok(json) = r.into_json::<Value>() {
                let tag = json
                    .get("tag_name")
                    .and_then(|v| v.as_str())
                    .unwrap_or("0.0.0");
                let latest = tag.trim_start_matches(['v', 'V']).to_string();
                let has_update = compare_semver(&latest, &current) > 0;
                let assets = json.get("assets").and_then(|v| v.as_array());
                let download_url = assets.and_then(|arr| {
                    arr.iter().find_map(|a| {
                        let name = a.get("name")?.as_str()?;
                        let url = a.get("browser_download_url")?.as_str()?;
                        #[cfg(target_os = "windows")]
                        if name.to_lowercase().ends_with(".exe") {
                            return Some(url.to_string());
                        }
                        #[cfg(target_os = "macos")]
                        if name.to_lowercase().ends_with(".dmg") && name.to_lowercase().contains("x64") {
                            return Some(url.to_string());
                        }
                        #[cfg(target_os = "linux")]
                        if name.to_lowercase().ends_with(".appimage") {
                            return Some(url.to_string());
                        }
                        None
                    })
                });
                return UpdateCheckResult {
                    has_update,
                    current_version: current,
                    latest_version: Some(latest),
                    release_name: json
                        .get("name")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    release_url: json
                        .get("html_url")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    download_url,
                    notes: json
                        .get("body")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    error: None,
                };
            }
        }
        Err(e) => {
            return UpdateCheckResult {
                has_update: false,
                current_version: current,
                latest_version: None,
                release_name: None,
                release_url: None,
                download_url: None,
                notes: None,
                error: Some(format!("Update check failed: {}", e)),
            };
        }
    }

    UpdateCheckResult {
        has_update: false,
        current_version: current,
        latest_version: None,
        release_name: None,
        release_url: None,
        download_url: None,
        notes: None,
        error: Some("Unable to parse GitHub release response".to_string()),
    }
}

#[tauri::command]
fn cad_download_and_install_update(app: AppHandle, download_url: String) -> InstallUpdateResult {
    let emit_prog = |percent: u8, status: &str| {
        let _ = app.emit(
            "cad:update-progress",
            UpdateProgress {
                percent,
                status: status.to_string(),
            },
        );
    };

    emit_prog(2, "Connecting to GitHub...");
    let resp = match ureq::get(&download_url)
        .set("User-Agent", "WireCAD-Updater")
        .call()
    {
        Ok(r) => r,
        Err(e) => {
            return InstallUpdateResult {
                ok: false,
                opened_browser: None,
                error: Some(e.to_string()),
            };
        }
    };

    let total: u64 = resp
        .header("content-length")
        .and_then(|s| s.parse().ok())
        .unwrap_or(0);
    let ext = if download_url.to_lowercase().ends_with(".dmg") {
        ".dmg"
    } else if download_url.to_lowercase().ends_with(".appimage") {
        ".AppImage"
    } else {
        ".exe"
    };
    let dest = std::env::temp_dir().join(format!("WireCAD-update-{}{}", now_iso(), ext));
    let mut file = match fs::File::create(&dest) {
        Ok(f) => f,
        Err(e) => {
            return InstallUpdateResult {
                ok: false,
                opened_browser: None,
                error: Some(e.to_string()),
            };
        }
    };

    let mut reader = resp.into_reader();
    let mut buf = [0u8; 65536];
    let mut downloaded: u64 = 0;
    let mut last_pct: u8 = 0;
    loop {
        match reader.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => {
                if let Err(e) = file.write_all(&buf[..n]) {
                    return InstallUpdateResult {
                        ok: false,
                        opened_browser: None,
                        error: Some(e.to_string()),
                    };
                }
                downloaded += n as u64;
                if total > 0 {
                    let pct = ((downloaded * 98) / total).min(98) as u8;
                    if pct > last_pct {
                        last_pct = pct;
                        emit_prog(pct, &format!("Downloading update ({}%)...", pct));
                    }
                }
            }
            Err(e) => {
                return InstallUpdateResult {
                    ok: false,
                    opened_browser: None,
                    error: Some(e.to_string()),
                };
            }
        }
    }
    drop(file);
    emit_prog(100, "Installing update & restarting...");

    #[cfg(target_os = "windows")]
    if ext == ".exe" {
        let local_app = std::env::var("LOCALAPPDATA").unwrap_or_default();
        let installed_exe = PathBuf::from(&local_app)
            .join("WireCAD")
            .join("WireCAD.exe");
        let current_exe = std::env::current_exe().unwrap_or_else(|_| installed_exe.clone());
        let ps_file = std::env::temp_dir().join(format!("wirecad-update-{}.ps1", now_iso()));
        let safe_dest = dest.to_string_lossy().replace('\'', "''");
        let safe_inst = installed_exe.to_string_lossy().replace('\'', "''");
        let safe_curr = current_exe.to_string_lossy().replace('\'', "''");
        let safe_ps = ps_file.to_string_lossy().replace('\'', "''");
        let pid = std::process::id();
        let ps_script = format!(
            "$ErrorActionPreference = 'SilentlyContinue'\r\n\
             for ($i = 0; $i -lt 20; $i++) {{\r\n\
               if (-not (Get-Process -Id {pid} -ErrorAction SilentlyContinue)) {{ break }}\r\n\
               Start-Sleep -Milliseconds 300\r\n\
             }}\r\n\
             Get-Process -Name 'WireCAD','wirecad' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue\r\n\
             Start-Sleep -Milliseconds 400\r\n\
             Start-Process -FilePath '{safe_dest}' -ArgumentList '/S' -PassThru -Wait | Out-Null\r\n\
             Start-Sleep -Milliseconds 600\r\n\
             Remove-Item -LiteralPath '{safe_dest}' -Force -ErrorAction SilentlyContinue\r\n\
             $targetExe = if (Test-Path -LiteralPath '{safe_inst}') {{ '{safe_inst}' }} elseif (Test-Path -LiteralPath '{safe_curr}') {{ '{safe_curr}' }} else {{ $null }}\r\n\
             if ($targetExe) {{ Start-Process -FilePath $targetExe }}\r\n\
             Remove-Item -LiteralPath '{safe_ps}' -Force -ErrorAction SilentlyContinue\r\n"
        );
        let _ = fs::write(&ps_file, ps_script);
        let _ = Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-WindowStyle",
                "Hidden",
                "-File",
                &ps_file.to_string_lossy(),
            ])
            .spawn();
        ALLOW_CLOSE.store(true, Ordering::SeqCst);
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(250));
            app.exit(0);
        });
        return InstallUpdateResult {
            ok: true,
            opened_browser: None,
            error: None,
        };
    }

    cad_open_external(dest.to_string_lossy().to_string());
    InstallUpdateResult {
        ok: true,
        opened_browser: None,
        error: None,
    }
}

#[tauri::command]
fn cad_list_serial_ports() -> Vec<SerialPortInfo> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let ps = r#"
$ports = [System.IO.Ports.SerialPort]::getportnames() | Sort-Object -Unique
$pnp = @{}
try {
  Get-CimInstance Win32_PnPEntity -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '\(COM\d+\)' } | ForEach-Object {
    if ($_.Name -match '\((COM\d+)\)') {
      $pnp[$matches[1]] = [pscustomobject]@{ Name = $_.Name; PnpId = [string]$_.PNPDeviceID }
    }
  }
} catch {}
$out = foreach ($p in $ports) {
  $info = $pnp[$p]
  $desc = if ($info) { $info.Name } else { "Serial Port ($p)" }
  $pnpId = if ($info) { $info.PnpId } else { "" }
  $isBt = ($desc -match 'Bluetooth|Wireless|Buds|Headset|Audio') -or ($pnpId -match 'BTHENUM|BTH')
  [pscustomobject]@{ port = $p; description = $desc; isBluetooth = [bool]$isBt }
}
@($out) | ConvertTo-Json -Compress
"#;
        if let Ok(output) = Command::new("powershell")
            .creation_flags(CREATE_NO_WINDOW)
            .args(["-NoProfile", "-Command", ps])
            .output()
        {
            let text = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if !text.is_empty() && text != "null" {
                if text.starts_with('[') {
                    if let Ok(mut list) = serde_json::from_str::<Vec<SerialPortInfo>>(&text) {
                        list.sort_by_key(|p| (p.is_bluetooth, p.port.clone()));
                        return list;
                    }
                } else if text.starts_with('{') {
                    if let Ok(single) = serde_json::from_str::<SerialPortInfo>(&text) {
                        return vec![single];
                    }
                }
            }
        }
    }
    Vec::new()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SerialDataPayload {
    pub port: String,
    pub line: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SerialErrorPayload {
    pub port: String,
    pub error: String,
}

#[tauri::command]
fn cad_disconnect_serial_port(port_name: Option<String>) {
    if let Ok(mut map) = serial_sessions().lock() {
        if let Some(p) = port_name {
            if let Some(sess) = map.remove(&p) {
                sess.active.store(false, Ordering::SeqCst);
            }
        } else {
            for (_, sess) in map.drain() {
                sess.active.store(false, Ordering::SeqCst);
            }
        }
    }
}

#[tauri::command]
fn cad_write_serial_port(port_name: Option<String>, data: String) -> Result<(), String> {
    let map = serial_sessions().lock().map_err(|e| e.to_string())?;
    if map.is_empty() {
        return Err("No USB serial device connected.".to_string());
    }
    if let Some(p) = port_name {
        if let Some(sess) = map.get(&p) {
            sess.tx.send(data.into_bytes()).map_err(|e| e.to_string())?;
            return Ok(());
        }
        return Err(format!("Port {} is not connected.", p));
    }
    if let Some(sess) = map.values().next() {
        sess.tx.send(data.into_bytes()).map_err(|e| e.to_string())?;
        Ok(())
    } else {
        Err("No USB serial device connected.".to_string())
    }
}

#[tauri::command]
fn cad_connect_serial_port(app: AppHandle, port_name: String, baud_rate: u32) -> Result<(), String> {
    let clean_port = port_name.trim().to_string();
    if let Ok(mut map) = serial_sessions().lock() {
        if let Some(prev) = map.remove(&clean_port) {
            prev.active.store(false, Ordering::SeqCst);
        }
    }
    std::thread::sleep(std::time::Duration::from_millis(80));

    #[cfg(target_os = "windows")]
    {
        use std::ffi::OsStr;
        use std::os::windows::ffi::OsStrExt;

        #[repr(C)]
        struct DCB {
            dcb_length: u32,
            baud_rate: u32,
            flags: u32,
            w_reserved: u16,
            x_on_lim: u16,
            x_off_lim: u16,
            byte_size: u8,
            parity: u8,
            stop_bits: u8,
            x_on_char: i8,
            x_off_char: i8,
            error_char: i8,
            eof_char: i8,
            evt_char: i8,
            w_reserved1: u16,
        }

        #[repr(C)]
        struct COMMTIMEOUTS {
            read_interval_timeout: u32,
            read_total_timeout_multiplier: u32,
            read_total_timeout_constant: u32,
            write_total_timeout_multiplier: u32,
            write_total_timeout_constant: u32,
        }

        extern "system" {
            fn CreateFileW(
                lp_file_name: *const u16,
                dw_desired_access: u32,
                dw_share_mode: u32,
                lp_security_attributes: *mut core::ffi::c_void,
                dw_creation_disposition: u32,
                dw_flags_and_attributes: u32,
                h_template_file: isize,
            ) -> isize;
            fn GetCommState(h_file: isize, lp_dcb: *mut DCB) -> i32;
            fn SetCommState(h_file: isize, lp_dcb: *const DCB) -> i32;
            fn SetCommTimeouts(h_file: isize, lp_comm_timeouts: *const COMMTIMEOUTS) -> i32;
            fn ReadFile(
                h_file: isize,
                lp_buffer: *mut u8,
                n_number_of_bytes_to_read: u32,
                lp_number_of_bytes_read: *mut u32,
                lp_overlapped: *mut core::ffi::c_void,
            ) -> i32;
            fn WriteFile(
                h_file: isize,
                lp_buffer: *const u8,
                n_number_of_bytes_to_write: u32,
                lp_number_of_bytes_written: *mut u32,
                lp_overlapped: *mut core::ffi::c_void,
            ) -> i32;
            fn CloseHandle(h_object: isize) -> i32;
        }

        const GENERIC_READ_WRITE: u32 = 0x8000_0000 | 0x4000_0000;
        const OPEN_EXISTING: u32 = 3;
        const INVALID_HANDLE: isize = -1;

        let dev_path = if port_name.starts_with(r"\\.\") {
            port_name.clone()
        } else {
            format!(r"\\.\{}", port_name.trim())
        };
        let wide: Vec<u16> = OsStr::new(&dev_path).encode_wide().chain(Some(0)).collect();
        let handle = unsafe {
            CreateFileW(
                wide.as_ptr(),
                GENERIC_READ_WRITE,
                0,
                core::ptr::null_mut(),
                OPEN_EXISTING,
                0,
                0,
            )
        };
        if handle == INVALID_HANDLE {
            return Err(format!("Could not open {} (busy or unavailable).", port_name));
        }

        let mut dcb: DCB = unsafe { core::mem::zeroed() };
        dcb.dcb_length = core::mem::size_of::<DCB>() as u32;
        if unsafe { GetCommState(handle, &mut dcb) } == 0 {
            unsafe { CloseHandle(handle) };
            return Err(format!("Failed to read port configuration for {}.", port_name));
        }
        dcb.baud_rate = baud_rate;
        dcb.byte_size = 8;
        dcb.parity = 0;
        dcb.stop_bits = 0;
        // fBinary = 1 (bit 0), fDtrControl = 1 (bit 4), fRtsControl = 1 (bit 12)
        dcb.flags = (dcb.flags & !((0b11 << 4) | (0b11 << 12))) | 0b1 | (1 << 4) | (1 << 12);
        if unsafe { SetCommState(handle, &dcb) } == 0 {
            unsafe { CloseHandle(handle) };
            return Err(format!("Failed to apply {} baud on {}.", baud_rate, port_name));
        }

        let timeouts = COMMTIMEOUTS {
            read_interval_timeout: 20,
            read_total_timeout_multiplier: 0,
            read_total_timeout_constant: 60,
            write_total_timeout_multiplier: 0,
            write_total_timeout_constant: 100,
        };
        unsafe { SetCommTimeouts(handle, &timeouts) };

        let (tx, rx) = mpsc::channel::<Vec<u8>>();
        let active_flag = Arc::new(AtomicBool::new(true));
        if let Ok(mut map) = serial_sessions().lock() {
            map.insert(
                clean_port.clone(),
                SerialSession {
                    active: active_flag.clone(),
                    tx,
                },
            );
        }
        let port_for_thread = clean_port.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 512];
            let mut line_acc = String::new();
            while active_flag.load(Ordering::SeqCst) {
                while let Ok(bytes) = rx.try_recv() {
                    if !bytes.is_empty() {
                        let mut written: u32 = 0;
                        unsafe {
                            WriteFile(
                                handle,
                                bytes.as_ptr(),
                                bytes.len() as u32,
                                &mut written,
                                core::ptr::null_mut(),
                            );
                        }
                    }
                }
                let mut read_bytes: u32 = 0;
                let ok = unsafe {
                    ReadFile(
                        handle,
                        buf.as_mut_ptr(),
                        buf.len() as u32,
                        &mut read_bytes,
                        core::ptr::null_mut(),
                    )
                };
                if ok == 0 {
                    let _ = app.emit(
                        "cad:serial-error",
                        SerialErrorPayload {
                            port: port_for_thread.clone(),
                            error: format!("{} disconnected.", port_for_thread),
                        },
                    );
                    break;
                }
                if read_bytes > 0 {
                    let chunk = String::from_utf8_lossy(&buf[..read_bytes as usize]);
                    line_acc.push_str(&chunk);
                    while let Some(pos) = line_acc.find('\n') {
                        let line = strip_ansi(line_acc[..pos].trim_end_matches('\r'));
                        line_acc.drain(..=pos);
                        if !line.trim().is_empty() {
                            let _ = app.emit(
                                "cad:serial-data",
                                SerialDataPayload {
                                    port: port_for_thread.clone(),
                                    line,
                                },
                            );
                        }
                    }
                    if line_acc.len() > 240 {
                        let flush = strip_ansi(line_acc.trim());
                        line_acc.clear();
                        if !flush.is_empty() {
                            let _ = app.emit(
                                "cad:serial-data",
                                SerialDataPayload {
                                    port: port_for_thread.clone(),
                                    line: flush,
                                },
                            );
                        }
                    }
                } else if !line_acc.is_empty() {
                    let flush = strip_ansi(line_acc.trim());
                    line_acc.clear();
                    if !flush.is_empty() {
                        let _ = app.emit(
                            "cad:serial-data",
                            SerialDataPayload {
                                port: port_for_thread.clone(),
                                line: flush,
                            },
                        );
                    }
                }
            }
            if let Ok(mut map) = serial_sessions().lock() {
                if let Some(curr) = map.get(&port_for_thread) {
                    if Arc::ptr_eq(&curr.active, &active_flag) {
                        map.remove(&port_for_thread);
                    }
                }
            }
            unsafe { CloseHandle(handle) };
        });

        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = (app, port_name, baud_rate);
        Err("Native serial reader is currently implemented for Windows; use WebSerial or external flasher.".to_string())
    }
}

#[tauri::command]
async fn cad_upload_firmware(
    app: AppHandle,
    port_name: String,
    board_kind: String,
    code: String,
) -> Result<String, String> {
    let clean_port = port_name.trim().to_string();
    cad_disconnect_serial_port(Some(clean_port.clone()));

    tauri::async_runtime::spawn_blocking(move || -> Result<String, String> {
        std::thread::sleep(std::time::Duration::from_millis(140));

        #[cfg(target_os = "windows")]
        use std::os::windows::process::CommandExt;
        #[cfg(target_os = "windows")]
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let emit_log = |msg: &str| {
            let _ = app.emit(
                "cad:serial-data",
                SerialDataPayload {
                    port: clean_port.clone(),
                    line: msg.to_string(),
                },
            );
        };

        let (fqbn, core_id, board_url) = match board_kind.as_str() {
            "esp32_devkit" | "esp32_cam" => (
                "esp32:esp32:esp32",
                "esp32:esp32",
                "https://espressif.github.io/arduino-esp32/package_esp32_index.json",
            ),
            "esp32_s3" | "arduino_nano_esp32" => (
                "esp32:esp32:esp32s3",
                "esp32:esp32",
                "https://espressif.github.io/arduino-esp32/package_esp32_index.json",
            ),
            "esp32_c3" | "seeed_xiao_esp32c3" => (
                "esp32:esp32:esp32c3",
                "esp32:esp32",
                "https://espressif.github.io/arduino-esp32/package_esp32_index.json",
            ),
            "esp32_c6" => (
                "esp32:esp32:esp32c6",
                "esp32:esp32",
                "https://espressif.github.io/arduino-esp32/package_esp32_index.json",
            ),
            "esp8266_nodemcu" => (
                "esp8266:esp8266:nodemcuv2",
                "esp8266:esp8266",
                "https://arduino.esp8266.com/stable/package_esp8266com_index.json",
            ),
            "arduino_uno" => ("arduino:avr:uno", "arduino:avr", ""),
            "arduino_nano" | "arduino_pro_mini" => ("arduino:avr:nano", "arduino:avr", ""),
            "arduino_mega" => ("arduino:avr:mega", "arduino:avr", ""),
            "arduino_leonardo" => ("arduino:avr:leonardo", "arduino:avr", ""),
            "arduino_uno_r4_minima" | "arduino_uno_r4_minima_in" => {
                ("arduino:renesas_uno:minima", "arduino:renesas_uno", "")
            }
            "arduino_uno_r4_wifi" | "arduino_uno_r4_wifi_in" => {
                ("arduino:renesas_uno:unor4wifi", "arduino:renesas_uno", "")
            }
            "rpi_pico" | "rpi_pico_w" => (
                "rp2040:rp2040:rpipico",
                "rp2040:rp2040",
                "https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json",
            ),
            _ => (
                "esp32:esp32:esp32",
                "esp32:esp32",
                "https://espressif.github.io/arduino-esp32/package_esp32_index.json",
            ),
        };

        let tools_dir = dirs_local_wirecad().join("tools");
        let _ = fs::create_dir_all(&tools_dir);
        let local_cli = tools_dir.join("arduino-cli.exe");

        let mut cli_path: Option<PathBuf> = None;
        for cand in [
            PathBuf::from("arduino-cli.exe"),
            PathBuf::from("arduino-cli"),
            local_cli.clone(),
        ] {
            let mut cmd = Command::new(&cand);
            cmd.arg("version");
            #[cfg(target_os = "windows")]
            cmd.creation_flags(CREATE_NO_WINDOW);
            if cmd.output().map(|o| o.status.success()).unwrap_or(false) {
                cli_path = Some(cand);
                break;
            }
        }

        if cli_path.is_none() {
            #[cfg(target_os = "windows")]
            {
                emit_log("[flash] First-time setup: downloading arduino-cli...");
                let zip_path = tools_dir.join("arduino-cli.zip");
                let ps_dl = format!(
                    "Invoke-WebRequest -Uri 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Windows_64bit.zip' -OutFile '{}'; Expand-Archive -Path '{}' -DestinationPath '{}' -Force",
                    zip_path.to_string_lossy(),
                    zip_path.to_string_lossy(),
                    tools_dir.to_string_lossy()
                );
                let out = Command::new("powershell")
                    .creation_flags(CREATE_NO_WINDOW)
                    .args(["-NoProfile", "-Command", &ps_dl])
                    .output()
                    .map_err(|e| e.to_string())?;
                let _ = fs::remove_file(&zip_path);
                if !out.status.success() || !local_cli.exists() {
                    return Err("Could not download arduino-cli automatically. Install Arduino IDE or check internet.".to_string());
                }
                cli_path = Some(local_cli);
            }
        }

        let cli = cli_path.ok_or_else(|| "arduino-cli not found.".to_string())?;

        // Check if required core is installed
        let mut list_cmd = Command::new(&cli);
        list_cmd.args(["core", "list"]);
        #[cfg(target_os = "windows")]
        list_cmd.creation_flags(CREATE_NO_WINDOW);
        let list_out = list_cmd.output().map_err(|e| e.to_string())?;
        let installed_cores = String::from_utf8_lossy(&list_out.stdout);
        if !installed_cores.contains(core_id) {
            emit_log(&format!("[flash] Installing {} board package (first time only, may take 1-2 min)...", core_id));
            let mut upd_cmd = Command::new(&cli);
            upd_cmd.args(["core", "update-index"]);
            if !board_url.is_empty() {
                upd_cmd.args(["--additional-urls", board_url]);
            }
            #[cfg(target_os = "windows")]
            upd_cmd.creation_flags(CREATE_NO_WINDOW);
            let _ = upd_cmd.output();

            let mut inst_cmd = Command::new(&cli);
            inst_cmd.args(["core", "install", core_id]);
            if !board_url.is_empty() {
                inst_cmd.args(["--additional-urls", board_url]);
            }
            #[cfg(target_os = "windows")]
            inst_cmd.creation_flags(CREATE_NO_WINDOW);
            let inst_out = inst_cmd.output().map_err(|e| e.to_string())?;
            if !inst_out.status.success() {
                let err_txt = String::from_utf8_lossy(&inst_out.stderr);
                return Err(format!("Failed to install {}: {}", core_id, err_txt.trim()));
            }
        }

        let sketch_name = format!("wirecad_fw_{}", now_iso());
        let sketch_dir = std::env::temp_dir().join(&sketch_name);
        fs::create_dir_all(&sketch_dir).map_err(|e| e.to_string())?;
        let ino_path = sketch_dir.join(format!("{}.ino", sketch_name));
        fs::write(&ino_path, &code).map_err(|e| e.to_string())?;

        let code_for_hist = code.clone();
        emit_log(&format!("[flash] Compiling for {} ({})...", board_kind, fqbn));
        let mut comp_cmd = Command::new(&cli);
        comp_cmd.args(["compile", "--fqbn", fqbn, &sketch_dir.to_string_lossy()]);
        #[cfg(target_os = "windows")]
        comp_cmd.creation_flags(CREATE_NO_WINDOW);
        let comp_out = comp_cmd.output().map_err(|e| e.to_string())?;
        if !comp_out.status.success() {
            let err_txt = String::from_utf8_lossy(&comp_out.stderr);
            let _ = fs::remove_dir_all(&sketch_dir);
            return Err(format!("Compile error: {}", err_txt.lines().take(6).collect::<Vec<_>>().join(" | ")));
        }

        emit_log(&format!("[flash] Uploading to {}...", clean_port));
        let mut up_cmd = Command::new(&cli);
        up_cmd.args(["upload", "-p", &clean_port, "--fqbn", fqbn, &sketch_dir.to_string_lossy()]);
        #[cfg(target_os = "windows")]
        up_cmd.creation_flags(CREATE_NO_WINDOW);
        let up_out = up_cmd.output().map_err(|e| e.to_string())?;
        let _ = fs::remove_dir_all(&sketch_dir);
        if !up_out.status.success() {
            let err_txt = String::from_utf8_lossy(&up_out.stderr);
            return Err(format!("Upload error on {}: {}", clean_port, err_txt.lines().take(5).collect::<Vec<_>>().join(" | ")));
        }

        emit_log(&format!("[flash] Upload complete on {}!", clean_port));
        let mac_opt = probe_esp_mac(&clean_port);
        save_flash_history(FlashHistoryEntry {
            port: clean_port.clone(),
            mac: mac_opt,
            board_kind: board_kind.clone(),
            code: code_for_hist,
            uploaded_at: now_iso().to_string(),
        });
        Ok(format!("Uploaded to {} ({})", clean_port, fqbn))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FlashHistoryEntry {
    pub port: String,
    pub mac: Option<String>,
    pub board_kind: String,
    pub code: String,
    pub uploaded_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BoardFirmwareInfo {
    pub port: String,
    pub chip: Option<String>,
    pub mac: Option<String>,
    pub flash_size: Option<String>,
    pub firmware_type: Option<String>,
    pub app_name: Option<String>,
    pub detected_strings: Vec<String>,
    pub last_code: Option<String>,
    pub last_board_kind: Option<String>,
    pub last_uploaded_at: Option<String>,
    pub summary: String,
}

fn parse_cstr_slice(bytes: &[u8]) -> String {
    let end = bytes.iter().position(|&b| b == 0).unwrap_or(bytes.len());
    String::from_utf8_lossy(&bytes[..end]).trim().to_string()
}

fn inspect_esp_flash_dump(bytes: &[u8]) -> (Option<String>, Option<String>, Vec<String>) {
    let mut app_name: Option<String> = None;
    // esp_app_desc_t magic: 0xABCD5432 little endian -> [0x32, 0x54, 0xCD, 0xAB]
    if let Some(pos) = bytes.windows(4).position(|w| w == [0x32, 0x54, 0xCD, 0xAB]) {
        if pos + 144 <= bytes.len() {
            let ver = parse_cstr_slice(&bytes[pos + 16..pos + 48]);
            let proj = parse_cstr_slice(&bytes[pos + 48..pos + 80]);
            let time = parse_cstr_slice(&bytes[pos + 80..pos + 96]);
            let date = parse_cstr_slice(&bytes[pos + 96..pos + 112]);
            let idf = parse_cstr_slice(&bytes[pos + 112..pos + 144]);
            let mut parts = Vec::new();
            if !proj.is_empty() {
                parts.push(proj);
            }
            if !ver.is_empty() {
                parts.push(format!("v{}", ver));
            }
            if !date.is_empty() {
                parts.push(format!("{} {}", date, time));
            }
            if !idf.is_empty() {
                parts.push(format!("IDF {}", idf));
            }
            if !parts.is_empty() {
                app_name = Some(parts.join(" · "));
            }
        }
    }

    // Extract readable ASCII strings from flash slice
    let mut strings: Vec<String> = Vec::new();
    let mut cur = Vec::new();
    for &b in bytes {
        if (0x20..=0x7e).contains(&b) {
            cur.push(b);
        } else {
            if cur.len() >= 7 && cur.len() <= 84 {
                let s = String::from_utf8_lossy(&cur).trim().to_string();
                let alpha_cnt = s.chars().filter(|c| c.is_ascii_alphabetic()).count();
                if alpha_cnt >= 4 && !strings.contains(&s) {
                    strings.push(s);
                }
            }
            cur.clear();
        }
    }

    let joined = strings.join("\n").to_lowercase();
    let fw_type = if joined.contains("micropython") {
        Some("MicroPython Firmware".to_string())
    } else if joined.contains("esphome") {
        Some("ESPHome Firmware".to_string())
    } else if joined.contains("tasmota") {
        Some("Tasmota Firmware".to_string())
    } else if joined.contains("at+gmr") || joined.contains("wroom-32") && joined.contains("at_customize") {
        Some("Espressif AT Firmware".to_string())
    } else if joined.contains("arduino") || joined.contains("setup") || joined.contains("wirecad_fw") {
        Some("Arduino ESP32 Sketch".to_string())
    } else if app_name.is_some() {
        Some("ESP-IDF / Compiled Firmware".to_string())
    } else {
        None
    };

    // Prioritize interesting user/app strings over low-level driver boilerplate
    let mut interesting: Vec<String> = strings
        .iter()
        .filter(|s| {
            let l = s.to_lowercase();
            (s.contains(' ') || l.contains("mode") || l.contains("ready") || l.contains("led") || l.contains("wifi") || l.contains("ble") || l.contains("at+"))
                && !l.contains("assertion")
                && !l.contains("guru meditation")
                && !l.contains("heap_caps")
        })
        .take(12)
        .cloned()
        .collect();
    if interesting.is_empty() {
        interesting = strings.into_iter().take(10).collect();
    }

    (fw_type, app_name, interesting)
}

fn find_esptool() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    use std::os::windows::process::CommandExt;
    #[cfg(target_os = "windows")]
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    for cand in [
        PathBuf::from("esptool.exe"),
        PathBuf::from("esptool"),
    ] {
        let mut cmd = Command::new(&cand);
        cmd.arg("version");
        #[cfg(target_os = "windows")]
        cmd.creation_flags(CREATE_NO_WINDOW);
        if cmd.output().map(|o| o.status.success()).unwrap_or(false) {
            return Some(cand);
        }
    }
    None
}

fn probe_esp_mac(port_name: &str) -> Option<String> {
    let tool = find_esptool()?;
    #[cfg(target_os = "windows")]
    use std::os::windows::process::CommandExt;
    #[cfg(target_os = "windows")]
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    let mut cmd = Command::new(tool);
    cmd.args(["--port", port_name, "read_mac"]);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    let out = cmd.output().ok()?;
    let txt = format!(
        "{}\n{}",
        String::from_utf8_lossy(&out.stdout),
        String::from_utf8_lossy(&out.stderr)
    );
    for line in txt.lines() {
        if let Some(pos) = line.find("MAC:") {
            let mac = line[pos + 4..].trim().to_string();
            if !mac.is_empty() {
                return Some(mac);
            }
        }
    }
    None
}

fn flash_history_path() -> PathBuf {
    dirs_local_wirecad().join("flash_history.json")
}

fn load_flash_history() -> Vec<FlashHistoryEntry> {
    let path = flash_history_path();
    fs::read_to_string(path)
        .ok()
        .and_then(|s| serde_json::from_str::<Vec<FlashHistoryEntry>>(&s).ok())
        .unwrap_or_default()
}

fn save_flash_history(entry: FlashHistoryEntry) {
    let path = flash_history_path();
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let mut list = load_flash_history();
    list.retain(|e| {
        if let (Some(a), Some(b)) = (&e.mac, &entry.mac) {
            a != b
        } else {
            e.port != entry.port
        }
    });
    list.insert(0, entry);
    list.truncate(20);
    if let Ok(json) = serde_json::to_string_pretty(&list) {
        let _ = fs::write(path, json);
    }
}

#[tauri::command]
async fn cad_inspect_board_firmware(
    port_name: String,
    board_kind: String,
) -> Result<BoardFirmwareInfo, String> {
    let clean_port = port_name.trim().to_string();
    cad_disconnect_serial_port(Some(clean_port.clone()));

    tauri::async_runtime::spawn_blocking(move || -> Result<BoardFirmwareInfo, String> {
        std::thread::sleep(std::time::Duration::from_millis(120));

        #[cfg(target_os = "windows")]
        use std::os::windows::process::CommandExt;
        #[cfg(target_os = "windows")]
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let mut chip: Option<String> = None;
        let mut mac: Option<String> = None;
        let mut flash_size: Option<String> = None;
        let mut firmware_type: Option<String> = None;
        let mut app_name: Option<String> = None;
        let mut detected_strings: Vec<String> = Vec::new();

        if board_kind.starts_with("esp") || board_kind == "arduino_nano_esp32" || board_kind == "seeed_xiao_esp32c3" {
            if let Some(tool) = find_esptool() {
                let mut cmd = Command::new(&tool);
                cmd.args(["--port", &clean_port, "flash_id"]);
                #[cfg(target_os = "windows")]
                cmd.creation_flags(CREATE_NO_WINDOW);
                if let Ok(out) = cmd.output() {
                    let txt = format!(
                        "{}\n{}",
                        String::from_utf8_lossy(&out.stdout),
                        String::from_utf8_lossy(&out.stderr)
                    );
                    for line in txt.lines() {
                        if let Some(p) = line.find("Chip is ") {
                            chip = Some(line[p + 8..].trim().to_string());
                        } else if let Some(p) = line.find("MAC:") {
                            mac = Some(line[p + 4..].trim().to_string());
                        } else if let Some(p) = line.find("Detected flash size:") {
                            flash_size = Some(line[p + 20..].trim().to_string());
                        }
                    }
                }

                // Read 192 KB from app partition (0x10000) to identify any uploaded firmware
                let dump_path = std::env::temp_dir().join(format!("wirecad-dump-{}.bin", now_iso()));
                let mut rd_cmd = Command::new(&tool);
                rd_cmd.args([
                    "--port",
                    &clean_port,
                    "--baud",
                    "921600",
                    "read_flash",
                    "0x10000",
                    "0x30000",
                    &dump_path.to_string_lossy(),
                ]);
                #[cfg(target_os = "windows")]
                rd_cmd.creation_flags(CREATE_NO_WINDOW);
                if rd_cmd.output().map(|o| o.status.success()).unwrap_or(false) {
                    if let Ok(bytes) = fs::read(&dump_path) {
                        let (ft, an, strs) = inspect_esp_flash_dump(&bytes);
                        firmware_type = ft;
                        app_name = an;
                        detected_strings = strs;
                    }
                }
                let _ = fs::remove_file(&dump_path);
            }
        }

        let history = load_flash_history();
        let matched = history.into_iter().find(|h| {
            if let (Some(a), Some(b)) = (&h.mac, &mac) {
                a.eq_ignore_ascii_case(b)
            } else {
                h.port.eq_ignore_ascii_case(&clean_port)
            }
        });

        let summary = match (&chip, &flash_size, &firmware_type, &matched) {
            (Some(c), Some(fsz), Some(ft), Some(_)) => {
                format!("{} ({}) · Detected: {} · Matching WireCAD source available below.", c, fsz, ft)
            }
            (Some(c), Some(fsz), Some(ft), None) => {
                format!("{} ({}) · Detected: {} (compiled flash binary; raw .ino source is not stored on-chip).", c, fsz, ft)
            }
            (Some(c), Some(fsz), None, _) => {
                format!("{} ({}) · Flash read complete.", c, fsz)
            }
            _ => format!("Board on {} · Firmware check complete.", clean_port),
        };

        Ok(BoardFirmwareInfo {
            port: clean_port,
            chip,
            mac,
            flash_size,
            firmware_type,
            app_name,
            detected_strings,
            last_code: matched.as_ref().map(|m| m.code.clone()),
            last_board_kind: matched.as_ref().map(|m| m.board_kind.clone()),
            last_uploaded_at: matched.map(|m| m.uploaded_at),
            summary,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

fn dirs_local_wirecad() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Ok(la) = std::env::var("LOCALAPPDATA") {
            return PathBuf::from(la).join("WireCAD");
        }
    }
    std::env::temp_dir().join("WireCAD")
}

#[tauri::command]
fn cad_confirm_close(app: AppHandle) {
    ALLOW_CLOSE.store(true, Ordering::SeqCst);
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            #[cfg(target_os = "windows")]
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.with_webview(|webview| unsafe {
                    if let Ok(core) = webview.controller().CoreWebView2() {
                        if let Ok(settings) = core.Settings() {
                            let _ = settings.SetAreDefaultContextMenusEnabled(false);
                            let _ = settings.SetAreDevToolsEnabled(false);
                            let _ = settings.SetIsStatusBarEnabled(false);
                        }
                    }
                });
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if !ALLOW_CLOSE.load(Ordering::SeqCst) {
                    api.prevent_close();
                    let _ = window.emit("cad:request-close", ());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            cad_get_default_projects_dir,
            cad_pick_directory,
            cad_create_project_folder,
            cad_open_project_folder,
            cad_save_project_to_folder,
            cad_export_gerbers_to_folder,
            cad_export_project_pdf,
            cad_get_recent_projects,
            cad_remove_recent_project,
            cad_show_item_in_folder,
            cad_open_external,
            cad_check_for_updates,
            cad_download_and_install_update,
            cad_list_serial_ports,
            cad_connect_serial_port,
            cad_disconnect_serial_port,
            cad_write_serial_port,
            cad_upload_firmware,
            cad_inspect_board_firmware,
            cad_confirm_close,
        ])
        .run(tauri::generate_context!())
        .expect("error while running WireCAD");
}
