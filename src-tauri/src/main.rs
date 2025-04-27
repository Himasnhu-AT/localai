#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ai_ollama;
mod storage;
mod system_stat;
mod logging;

use log::{error, info, warn};

fn main() {
    // Initialize the logger
    if let Err(e) = logging::init_logger() {
        eprintln!("Failed to initialize logger: {:?}", e);
    }

    info!("Starting Local AI application");
    
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            ai_ollama::ollama_active,
            ai_ollama::ollama_models_present,
            ai_ollama::ollama_model_info,
            ai_ollama::generate_response_ollama,
            system_stat::get_system_info, // Uncommented system stats
            storage::get_chat_history,
            logging::get_application_logs, // Add the new command to get logs
        ])
        .setup(|app| {
            info!("Application setup completed");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
        
    info!("Application shutting down");
}
