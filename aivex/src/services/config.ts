export let API_URL = "http://127.0.0.1:8000";

export function setApiPort(port: number) {
  if (Number.isFinite(port) && port > 0) {
    API_URL = `http://127.0.0.1:${port}`;
  }
}
