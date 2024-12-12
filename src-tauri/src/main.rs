#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod system_stat;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![system_stat::get_system_specs])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
