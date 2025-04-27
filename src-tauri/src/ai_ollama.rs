use ai_rs::{ollama::GenerateRequest, OllamaClient};
use tauri::command;
use log::{info, error};
use std::time::SystemTime;
use crate::storage::{Chat, ChatMessage, load_chat, save_chat};
use rand::{Rng, thread_rng};
use rand::distributions::Alphanumeric;

const URL: &str = "http://localhost:11434";
const MODEL: &str = "llama3.2:1b";
const API_KEY: &str = "none";

// Generate a random ID string
fn generate_id() -> String {
    let timestamp = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();
        
    let random_suffix: String = thread_rng()
        .sample_iter(&Alphanumeric)
        .take(8)
        .map(char::from)
        .collect();
        
    format!("{}-{}", timestamp, random_suffix)
}

#[command]
pub async fn ollama_active() -> Result<String, String> {
    let ollama = OllamaClient::new(URL, API_KEY);

    match ollama.active().await {
        Ok(active) => Ok(format!("Ollama service active: {}", active)),
        Err(e) => Err(format!("Error checking Ollama service status: {}", e)),
    }
}

#[command]
pub async fn ollama_models_present() -> Result<Vec<String>, String> {
    let ollama = OllamaClient::new(URL, API_KEY);

    match ollama.list_models().await {
        Ok(response) => Ok(response
            .models
            .into_iter()
            .map(|model| model.name)
            .collect()),
        Err(e) => Err(format!("Error listing models: {}", e)),
    }
}

#[command]
pub async fn ollama_model_info() -> Result<String, String> {
    let ollama = OllamaClient::new(URL, API_KEY);

    match ollama.show_model_info(MODEL).await {
        #[allow(unused_variables)]
        Ok(model_info) => Ok("Received Model info".to_string()),
        Err(e) => Err(format!("Error showing model info: {}", e)),
    }
}

#[command]
pub async fn generate_response_ollama(
    app: tauri::AppHandle,
    model: String, 
    prompt: String, 
    agent: Option<String>,
    chat_id: Option<String>,
    chat_title: Option<String>
) -> Result<String, String> {
    info!("Creating new OllamaClient with base_url: {}", URL);
    let ollama = OllamaClient::new(URL, API_KEY);
    
    // Log the request parameters
    info!("Generating completion with model: {}, prompt: {}", model, prompt);
    if let Some(agent_type) = &agent {
        info!("Using agent type: {}", agent_type);
    }
    
    // Get current chat or create a new one
    let mut chat = if let Some(id) = &chat_id {
        match load_chat(app.clone(), id.clone()) {
            Ok(existing_chat) => {
                info!("Using existing chat with ID: {}", id);
                existing_chat
            },
            Err(e) => {
                error!("Failed to load chat {}, creating new: {}", id, e);
                // Create a new chat
                Chat {
                    id: id.clone(),
                    title: chat_title.clone().unwrap_or_else(|| "New Chat".to_string()),
                    messages: vec![
                        ChatMessage {
                            role: "assistant".to_string(),
                            content: "Hello! How can I assist you today?".to_string(),
                        }
                    ],
                    created_at: SystemTime::now()
                        .duration_since(SystemTime::UNIX_EPOCH)
                        .unwrap_or_default()
                        .as_millis() as u64,
                    updated_at: SystemTime::now()
                        .duration_since(SystemTime::UNIX_EPOCH)
                        .unwrap_or_default()
                        .as_millis() as u64,
                }
            }
        }
    } else {
        // No chat ID provided, this is a new chat
        info!("Creating a new chat");
        Chat {
            id: generate_id(),
            title: chat_title.clone().unwrap_or_else(|| {
                // Create a title from the prompt
                let first_line = prompt.split('\n').next().unwrap_or(&prompt);
                if first_line.len() > 30 {
                    format!("{}...", &first_line[0..27])
                } else {
                    first_line.to_string()
                }
            }),
            messages: vec![
                ChatMessage {
                    role: "assistant".to_string(),
                    content: "Hello! How can I assist you today?".to_string(),
                }
            ],
            created_at: SystemTime::now()
                .duration_since(SystemTime::UNIX_EPOCH)
                .unwrap_or_default()
                .as_millis() as u64,
            updated_at: SystemTime::now()
                .duration_since(SystemTime::UNIX_EPOCH)
                .unwrap_or_default()
                .as_millis() as u64,
        }
    };
    
    // Add user message to chat
    chat.messages.push(ChatMessage {
        role: "user".to_string(),
        content: prompt.clone(),
    });
    
    // Update timestamp
    chat.updated_at = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    
    // Generate the AI response
    let generate_request = GenerateRequest {
        model,
        prompt,
        stream: None,
        options: None,
    };
    
    info!("Generating completion with URL: {}/api/generate", URL);
    match ollama.generate_completion(generate_request).await {
        Ok(response) => {
            info!("Successfully generated completion.");
            let ai_response = response.response;
            
            // Add AI response to chat
            chat.messages.push(ChatMessage {
                role: "assistant".to_string(),
                content: ai_response.clone(),
            });
            
            // Save the updated chat with both messages
            match save_chat(app.clone(), chat.clone()) {
                Ok(_) => info!("Successfully saved chat with ID: {}", chat.id),
                Err(e) => error!("Failed to save chat: {}", e)
            }
            
            // Return chat ID and response
            let result = serde_json::json!({
                "id": chat.id,
                "title": chat.title,
                "response": ai_response
            });
            
            Ok(result.to_string())
        },
        Err(e) => {
            error!("Error generating completion: {}", e);
            Err(format!("Error generating completion: {}", e))
        }
    }
}
