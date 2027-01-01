fn main() {
    println!("cargo:rerun-if-changed=../build/icon.ico");
    println!("cargo:rerun-if-changed=../build/icon.png");
    tauri_build::build()
}
