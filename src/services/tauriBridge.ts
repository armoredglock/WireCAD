import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

export function initTauriBridge(): void {
  if (typeof window === 'undefined') return;
  const isTauri = Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
  if (!isTauri || window.circuitCAD) return;

  window.circuitCAD = {
    isDesktop: true,
    getDefaultProjectsDir: () => invoke<string>('cad_get_default_projects_dir'),
    pickDirectory: () => invoke<string | null>('cad_pick_directory'),
    createProjectFolder: (args) =>
      invoke('cad_create_project_folder', {
        baseDir: args.baseDir,
        name: args.name,
        project: args.project,
        boardLabel: args.boardLabel,
      }),
    openProjectFolder: (folderPath) =>
      invoke('cad_open_project_folder', { folderPath: folderPath ?? null }),
    saveProjectToFolder: (args) =>
      invoke('cad_save_project_to_folder', {
        folderPath: args.folderPath,
        project: args.project,
        boardLabel: args.boardLabel,
      }),
    exportGerbersToFolder: (args) =>
      invoke('cad_export_gerbers_to_folder', {
        folderPath: args.folderPath,
        bundle: args.bundle,
      }),
    exportProjectPdf: (args) =>
      invoke('cad_export_project_pdf', {
        html: args.html,
        defaultFileName: args.defaultFileName,
      }),
    getRecentProjects: () => invoke('cad_get_recent_projects'),
    removeRecentProject: (folderPath) =>
      invoke('cad_remove_recent_project', { folderPath }),
    showItemInFolder: (targetPath) =>
      invoke('cad_show_item_in_folder', { targetPath }),
    checkForUpdates: (repoSlug) =>
      invoke('cad_check_for_updates', { repoSlug }),
    downloadAndInstallUpdate: (downloadUrl) =>
      invoke('cad_download_and_install_update', { downloadUrl }),
    onUpdateProgress: (cb) => {
      let unlisten: (() => void) | undefined;
      void listen<{ percent: number; status: string }>('cad:update-progress', (ev) => {
        cb(ev.payload);
      }).then((fn) => {
        unlisten = fn;
      });
      return () => {
        unlisten?.();
      };
    },
    openExternal: (url) => invoke('cad_open_external', { url }),
    listSerialPorts: () =>
      invoke<Array<{ port: string; description: string; isBluetooth: boolean }>>('cad_list_serial_ports'),
    connectSerialPort: (portName, baudRate) =>
      invoke('cad_connect_serial_port', { portName, baudRate }),
    disconnectSerialPort: (portName) => invoke('cad_disconnect_serial_port', { portName: portName ?? null }),
    writeSerialPort: (data, portName) => invoke('cad_write_serial_port', { data, portName: portName ?? null }),
    uploadFirmware: (args) =>
      invoke<string>('cad_upload_firmware', {
        portName: args.portName,
        boardKind: args.boardKind,
        code: args.code,
      }),
    inspectBoardFirmware: (args) =>
      invoke('cad_inspect_board_firmware', {
        portName: args.portName,
        boardKind: args.boardKind,
      }),
    onSerialData: (cb) => {
      let unlisten: (() => void) | undefined;
      void listen<{ port: string; line: string }>('cad:serial-data', (ev) => {
        cb(ev.payload);
      }).then((fn) => {
        unlisten = fn;
      });
      return () => {
        unlisten?.();
      };
    },
    onSerialError: (cb) => {
      let unlisten: (() => void) | undefined;
      void listen<{ port: string; error: string }>('cad:serial-error', (ev) => {
        cb(ev.payload);
      }).then((fn) => {
        unlisten = fn;
      });
      return () => {
        unlisten?.();
      };
    },
    onRequestClose: (cb) => {
      let unlisten: (() => void) | undefined;
      void listen('cad:request-close', () => cb()).then((fn) => {
        unlisten = fn;
      });
      return () => {
        unlisten?.();
      };
    },
    confirmClose: () => {
      void invoke('cad_confirm_close');
    },
  };
}
