import urllib.request, json, urllib.error

payload = json.dumps({
    "message": "What projects are active? Give me their names and contract values.",
    "session_id": "test-live-001",
    "project_id": "",
    "use_local_llm": False
}).encode("utf-8")

req = urllib.request.Request(
    "http://localhost:8000/api/chat",
    data=payload,
    headers={"Content-Type": "application/json"},
    method="POST"
)

try:
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.loads(r.read())
        print("STATUS: 200 OK")
        print("\n" + "="*60)
        print("CHAMBERLAIN RESPONSE:")
        print("="*60)
        print(data.get("reply", data))
except urllib.error.HTTPError as e:
    body = e.read().decode()
    print(f"ERROR {e.code}: {body}")
except Exception as e:
    print(f"ERROR: {e}")
