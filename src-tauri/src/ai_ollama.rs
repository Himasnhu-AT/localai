use ai_rs::{ollama::GenerateRequest, OllamaClient};
use tauri::command;

const URL: &str = "http://localhost:11434";
const MODEL: &str = "llama3.2:1b";
const API_KEY: &str = "none";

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
pub async fn generate_response_ollama(model: String, prompt: String) -> Result<String, String> {
    let ollama = OllamaClient::new(URL, API_KEY);

    let generate_request = GenerateRequest {
        model,
        prompt,
        stream: None,
        options: None,
    };

    match ollama.generate_completion(generate_request).await {
        Ok(response) => Ok(format!("Generated response: {:?}", response.response)),
        Err(e) => Err(format!("Error generating completion: {}", e)),
    }
}
