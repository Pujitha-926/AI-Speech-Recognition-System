import importlib.util
from pathlib import Path

module_path = Path(__file__).resolve().parent.parent / "fastapi_app.py"
spec = importlib.util.spec_from_file_location("fastapi_app_module", module_path)
if spec is None or spec.loader is None:
    raise ImportError(f"Unable to load FastAPI app module from {module_path}")

module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

app = module.app
