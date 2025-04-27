use serde::{Deserialize, Serialize};
use std::fs::{self, File, OpenOptions};
use std::io::{Read, Write};
use std::path::PathBuf;
use tauri::{api::path::app_data_dir, command, AppHandle};
use log::{info, error};

/*
* Chat history entry containing title and id of the chat
*/
#[derive(Serialize, Deserialize, Clone)]
pub struct ChatHistory {
    pub title: String,
    pub id: String,
}

impl ChatHistory {
    pub fn new(title: String, id: String) -> Self {
        Self { title, id }
    }
}

/*
* Chat message format
*/
#[derive(Serialize, Deserialize, Clone, Debug)]  // Added Debug trait
pub struct ChatMessage {
    pub role: String, // "user" or "assistant"
    pub content: String,
}

/*
* Full chat including messages and metadata
*/
#[derive(Serialize, Deserialize, Debug, Clone)]  // Added Clone trait
pub struct Chat {
    pub id: String,
    pub title: String,
    pub messages: Vec<ChatMessage>,
    pub created_at: u64, // Unix timestamp
    pub updated_at: u64, // Unix timestamp
}

// Get chats directory path
fn get_chats_dir(app: &AppHandle) -> PathBuf {
    let app_dir = match app_data_dir(&app.config()) {
        Some(path) => {
            info!("App data directory: {:?}", path);
            path
        },
        None => {
            error!("Failed to get app data directory");
            panic!("Failed to get app data directory");
        }
    };
    
    // Create the directory structure differently
    let app_subdir = app_dir.join("chats");
    
    // Print the full path we're trying to create
    info!("Attempting to create directory at: {:?}", app_subdir);
    
    // Create directory if it doesn't exist
    if !app_subdir.exists() {
        info!("Creating chats directory as it doesn't exist");
        match fs::create_dir_all(&app_subdir) {
            Ok(_) => info!("Successfully created chats directory"),
            Err(e) => {
                error!("Failed to create chats directory: {:?}", e);
                panic!("Failed to create chats directory: {:?}", e);
            }
        };
    } else {
        info!("Chats directory already exists");
    }
    
    app_subdir
}

// Get chat history database file path
fn get_chat_history_path(app: &AppHandle) -> PathBuf {
    let app_dir = match app_data_dir(&app.config()) {
        Some(path) => {
            info!("App data directory for history: {:?}", path);
            path
        },
        None => {
            error!("Failed to get app data directory for history");
            panic!("Failed to get app data directory for history");
        }
    };
    
    // Put the history file directly in the app directory
    let history_file = app_dir.join("chat_history.json");
    info!("History file path: {:?}", history_file);
    
    // Create parent dir if needed
    if let Some(parent) = history_file.parent() {
        if !parent.exists() {
            match fs::create_dir_all(parent) {
                Ok(_) => info!("Created parent directory for history file"),
                Err(e) => error!("Failed to create parent directory: {:?}", e)
            }
        }
    }
    
    history_file
}

// Load chat history from disk
fn load_chat_history(app: &AppHandle) -> Vec<ChatHistory> {
    let history_path = get_chat_history_path(app);
    
    if !history_path.exists() {
        return Vec::new();
    }
    
    let mut file = File::open(history_path).expect("Failed to open chat history file");
    let mut contents = String::new();
    file.read_to_string(&mut contents).expect("Failed to read chat history file");
    
    if contents.is_empty() {
        return Vec::new();
    }
    
    serde_json::from_str(&contents).unwrap_or_else(|_| {
        info!("Failed to parse chat history, returning empty list");
        Vec::new()
    })
}

// Save chat history to disk
fn save_chat_history(app: &AppHandle, history: &Vec<ChatHistory>) -> Result<(), String> {
    let history_path = get_chat_history_path(app);
    
    let json = serde_json::to_string(&history)
        .map_err(|e| format!("Failed to serialize chat history: {}", e))?;
    
    let mut file = OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(true)
        .open(history_path)
        .map_err(|e| format!("Failed to open chat history file for writing: {}", e))?;
    
    file.write_all(json.as_bytes())
        .map_err(|e| format!("Failed to write chat history: {}", e))?;
    
    Ok(())
}

// Command to get all chat history
#[command]
pub fn get_chat_history(app: AppHandle) -> Result<Vec<ChatHistory>, String> {
    let history = load_chat_history(&app);
    Ok(history)
}

// Command to save a new chat
#[command]
pub fn save_chat(app: AppHandle, chat: Chat) -> Result<(), String> {
    info!("Attempting to save chat with ID: {}", chat.id);
    
    let chats_dir = get_chats_dir(&app);
    info!("Using chats directory: {:?}", chats_dir);
    
    let chat_path = chats_dir.join(format!("{}.json", chat.id));
    info!("Full chat file path: {:?}", chat_path);
    
    // Validate chat data
    if chat.messages.is_empty() {
        error!("Cannot save chat with empty messages");
        return Err("Cannot save chat with empty messages".to_string());
    }
    
    info!("Chat data to save: {:?}", chat);
    
    let json = match serde_json::to_string_pretty(&chat) {
        Ok(j) => {
            info!("Successfully serialized chat to JSON");
            j
        },
        Err(e) => {
            let error_msg = format!("Failed to serialize chat: {}", e);
            error!("{}", error_msg);
            return Err(error_msg);
        }
    };
    
    // Create parent directories if they don't exist
    if let Some(parent) = chat_path.parent() {
        if !parent.exists() {
            info!("Creating parent directories: {:?}", parent);
            if let Err(e) = fs::create_dir_all(parent) {
                let error_msg = format!("Failed to create parent directories: {}", e);
                error!("{}", error_msg);
                return Err(error_msg);
            }
        }
    }
    
    // Write the chat file
    let file_result = OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(true)
        .open(&chat_path);
        
    let mut file = match file_result {
        Ok(f) => {
            info!("Successfully opened file for writing");
            f
        },
        Err(e) => {
            let error_msg = format!("Failed to open chat file for writing: {}", e);
            error!("{}", error_msg);
            return Err(error_msg);
        }
    };
    
    if let Err(e) = file.write_all(json.as_bytes()) {
        let error_msg = format!("Failed to write chat data: {}", e);
        error!("{}", error_msg);
        return Err(error_msg);
    }
    
    info!("Successfully wrote chat file to: {:?}", chat_path);
    
    // Verify file was actually created
    if !chat_path.exists() {
        let error_msg = format!("Chat file was not created at: {:?}", chat_path);
        error!("{}", error_msg);
        return Err(error_msg);
    }
    
    info!("Verified chat file exists after writing");
    
    // Update chat history
    let mut history = load_chat_history(&app);
    info!("Current chat history has {} entries", history.len());
    
    // Check if this chat ID already exists in history
    if !history.iter().any(|h| h.id == chat.id) {
        // Add new entry if not found
        info!("Adding new chat to history: {} ({})", chat.title, chat.id);
        history.push(ChatHistory::new(chat.title.clone(), chat.id.clone()));
    } else {
        // Update title if ID exists
        info!("Updating existing chat in history: {} ({})", chat.title, chat.id);
        for h in history.iter_mut() {
            if h.id == chat.id {
                h.title = chat.title.clone();
                break;
            }
        }
    }
    
    // Save the updated history
    match save_chat_history(&app, &history) {
        Ok(_) => {
            info!("Successfully updated chat history");
            Ok(())
        },
        Err(e) => {
            error!("Failed to update chat history: {}", e);
            Err(e)
        }
    }
}

// Command to load a specific chat by ID
#[command]
pub fn load_chat(app: AppHandle, id: String) -> Result<Chat, String> {
    let chats_dir = get_chats_dir(&app);
    let chat_path = chats_dir.join(format!("{}.json", id));
    
    if !chat_path.exists() {
        return Err(format!("Chat with ID {} not found", id));
    }
    
    let mut file = File::open(chat_path)
        .map_err(|e| format!("Failed to open chat file: {}", e))?;
    
    let mut contents = String::new();
    file.read_to_string(&mut contents)
        .map_err(|e| format!("Failed to read chat file: {}", e))?;
    
    serde_json::from_str(&contents)
        .map_err(|e| format!("Failed to parse chat: {}", e))
}

// Command to update chat title
#[command]
pub fn update_chat_title(app: AppHandle, id: String, new_title: String) -> Result<(), String> {
    // Update in chat history
    let mut history = load_chat_history(&app);
    let mut found = false;
    
    for h in history.iter_mut() {
        if h.id == id {
            h.title = new_title.clone();
            found = true;
            break;
        }
    }
    
    if !found {
        return Err(format!("Chat with ID {} not found in history", id));
    }
    
    save_chat_history(&app, &history)?;
    
    // Also update the title in the actual chat file
    let chats_dir = get_chats_dir(&app);
    let chat_path = chats_dir.join(format!("{}.json", id));
    
    if !chat_path.exists() {
        return Err(format!("Chat file with ID {} not found", id));
    }
    
    let mut file = File::open(&chat_path)
        .map_err(|e| format!("Failed to open chat file: {}", e))?;
    
    let mut contents = String::new();
    file.read_to_string(&mut contents)
        .map_err(|e| format!("Failed to read chat file: {}", e))?;
    
    let mut chat: Chat = serde_json::from_str(&contents)
        .map_err(|e| format!("Failed to parse chat: {}", e))?;
    
    chat.title = new_title;
    
    let json = serde_json::to_string(&chat)
        .map_err(|e| format!("Failed to serialize chat: {}", e))?;
    
    let mut file = OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(true)
        .open(chat_path)
        .map_err(|e| format!("Failed to open chat file for writing: {}", e))?;
    
    file.write_all(json.as_bytes())
        .map_err(|e| format!("Failed to write chat: {}", e))?;
    
    Ok(())
}

// Command to delete a chat
#[command]
pub fn delete_chat(app: AppHandle, id: String) -> Result<(), String> {
    // Remove from chat history
    let mut history = load_chat_history(&app);
    history.retain(|h| h.id != id);
    save_chat_history(&app, &history)?;
    
    // Delete chat file
    let chats_dir = get_chats_dir(&app);
    let chat_path = chats_dir.join(format!("{}.json", id));
    
    if chat_path.exists() {
        fs::remove_file(chat_path)
            .map_err(|e| format!("Failed to delete chat file: {}", e))?;
    }
    
    Ok(())
}
