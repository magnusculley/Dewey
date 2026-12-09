from typing import Any


class LLM:
    provider: str | None = None
    api_key: str | None = None
    client: Any | None = None
    models: list[str] | None = None
    model: str | None = None

    def __init__(self):
        self.provider = None
        self.api_key = None
        self.client = None
        self.models = None
        self.model = None

    def set_provider(self, provider: str):
        self.provider = provider

    def set_and_verify_api_key(self, api_key: str, provider: str):
        from any_llm import AnyLLM

        self.model = None
        self.models = None
        self.client = AnyLLM.create(provider=provider.lower(), api_key=api_key)
        self.provider = provider
        self.api_key = api_key
        # verify key by trying to list models
        try:
            self.models = [model.id for model in self.client.list_models() if model.id]
            return True
        except Exception as e:
            print(f"Error verifying API key: {e}")
            return False

    def list_models(self):
        if self.client is None:
            raise RuntimeError("API key has not been configured.")
        try:
            models = [model for model in self.client.list_models() if model.id]
            self.models = [model.id for model in models]
        except Exception as e:
            raise RuntimeError(f"Error listing models: {e}") from e
        return models

    def set_model(self, model_name: str):
        if self.client is None:
            raise RuntimeError("API key has not been configured.")
        if not model_name or self.models is None or model_name not in self.models:
            raise RuntimeError(f"Model '{model_name}' is not available for the configured API key.")
        self.model = model_name
    def generate_response(self, transcript: str) -> str:
        if self.client is None:
            raise RuntimeError("API key has not been configured.")
        if self.model is None:
            raise RuntimeError("A model has not been selected.")

        response = self.client.completion(
            model=self.model,
            messages=[{"role": "user", "content": "This is a transcript, provide a summary: "+transcript}],
        )
        content = response.choices[0].message.content
        if content is None:
            raise RuntimeError("The model returned no text response.")
        return content
