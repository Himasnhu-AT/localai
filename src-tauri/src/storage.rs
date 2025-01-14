/*
* Simulate memory storage for the app
*/

use serde::Serialize;
use tauri::command;

/*
* `chat history` have a array of title and id of the chat
*/
#[derive(Serialize)]
pub struct ChatHistory {
    pub title: String,
    pub id: String,
}

impl ChatHistory {
    pub fn new(title: String, id: String) -> Self {
        Self { title, id }
    }
}

#[command]
pub fn get_chat_history() -> String {
    let chat_history = vec![
        ChatHistory::new("find userId".to_string(), "1".to_string()),
        ChatHistory::new("Hello".to_string(), "2".to_string()),
    ];

    serde_json::to_string(&chat_history).unwrap()
}
