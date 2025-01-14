#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ai_ollama;
mod storage;
mod system_stat;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            ai_ollama::ollama_active,
            ai_ollama::ollama_models_present,
            ai_ollama::ollama_model_info,
            ai_ollama::generate_response_ollama,
            // system_stat::get_system_specs,
            storage::get_chat_history, // Register the new command here
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
