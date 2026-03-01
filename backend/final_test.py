"""
Final integration test for MasterBuilder - all critical paths
"""
import sys, time, threading
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
sys.path.insert(0, 'D:\\INSTALLSURE\\backend')

import uvicorn
from app.main import app

def run_server():
    uvicorn.run(app, host='127.0.0.1', port=8003, log_level='error')

t = threading.Thread(target=run_server, daemon=True)
t.start()
time.sleep(3)

import requests

results = {}

# Test 1: Health
r = requests.get('http://127.0.0.1:8003/api/health')
results['health'] = r.status_code
print(f"1. HEALTH: {r.status_code} - {r.json().get('status')}")

# Test 2: Projects list
r = requests.get('http://127.0.0.1:8003/api/projects')
results['projects'] = r.status_code
data = r.json()
print(f"2. PROJECTS: {r.status_code} - {len(data)} projects found")
proj_id = data[0]['id'] if data else ''

# Test 3: Dashboard
r = requests.get('http://127.0.0.1:8003/api/dashboard')
results['dashboard'] = r.status_code
d = r.json()
print(f"3. DASHBOARD: {r.status_code} - active:{d.get('active_projects')} tasks:{d.get('open_tasks')} rfis:{d.get('open_rfis')}")

# Test 4: Agentic chat - project data query
r = requests.post('http://127.0.0.1:8003/api/chat', json={
    'message': 'List active projects and their open task counts',
    'session_id': 'final_test',
    'project_id': proj_id
})
results['chat'] = r.status_code
if r.status_code == 200:
    reply = r.json().get('response', r.json().get('reply', ''))
    has_data = len(reply) > 20
    print(f"4. CHAT (agentic): {r.status_code} - reply length:{len(reply)} has_content:{has_data}")
    print(f"   Preview: {reply[:150].encode('ascii','replace').decode()}")
else:
    print(f"4. CHAT ERROR: {r.status_code} - {r.text[:200]}")

# Test 5: Cognito memory set + get
r = requests.post('http://127.0.0.1:8003/api/memory', json={
    'scope': 'global', 'key': 'test_memory_key', 'value': 'persistent test value', 'source': 'test'
})
results['memory_set'] = r.status_code
r2 = requests.get('http://127.0.0.1:8003/api/memory?scope=global')
results['memory_get'] = r2.status_code
mem = r2.json()
has_key = 'test_memory_key' in mem
print(f"5. COGNITO MEMORY: set:{r.status_code} get:{r2.status_code} key_stored:{has_key}")
print(f"   Stored facts: {list(mem.keys())[:5]}")

# Test 6: Chamberlain insight
r = requests.post('http://127.0.0.1:8003/api/chamberlain/insight', data={
    'page': 'dashboard',
    'project_id': proj_id
})
results['insight'] = r.status_code
if r.status_code == 200:
    insight = r.json().get('insight', '')
    print(f"6. INSIGHT: {r.status_code} - length:{len(insight)}")
    print(f"   Preview: {insight[:120].encode('ascii','replace').decode()}")
else:
    print(f"6. INSIGHT ERROR: {r.status_code} - {r.text[:200]}")

# Test 7: Knowledge base
r = requests.get(f'http://127.0.0.1:8003/api/knowledge/stats/{proj_id or "test"}')
results['knowledge'] = r.status_code
print(f"7. KNOWLEDGE BASE: {r.status_code}")

# Test 8: Voice transcribe endpoint exists
import io
fake_audio = io.BytesIO(b'\x00' * 100)
r = requests.post('http://127.0.0.1:8003/api/voice/transcribe',
    files={'file': ('test.webm', fake_audio, 'audio/webm')})
results['voice'] = r.status_code
print(f"8. VOICE/WHISPER: {r.status_code} (500=model error ok, 404=route missing=BAD)")

# Test 9: Chat v2 (RAG)
r = requests.post('http://127.0.0.1:8003/api/chat/v2', json={
    'message': 'What projects are active?',
    'session_id': 'test_v2',
    'project_id': proj_id
})
results['chat_v2'] = r.status_code
print(f"9. CHAT V2 (RAG): {r.status_code}")

# Test 10: RFIs, Tasks, Change Orders
for endpoint in ['rfis', 'tasks', 'change-orders', 'employees', 'safety', 'submittals', 'materials', 'invoices']:
    r = requests.get(f'http://127.0.0.1:8003/api/{endpoint}')
    results[endpoint] = r.status_code

print(f"\n10. DATA ENDPOINTS:")
for ep in ['rfis', 'tasks', 'change-orders', 'employees', 'safety', 'submittals', 'materials', 'invoices']:
    status = results.get(ep, 'N/A')
    mark = "OK" if status == 200 else "FAIL"
    print(f"   /{ep}: {status} [{mark}]")

# Summary
passed = sum(1 for v in results.values() if v == 200)
total = len(results)
voice_ok = results.get('voice') in [200, 500]  # 500 = no real audio, route exists

print(f"\n{'='*50}")
print(f"RESULTS: {passed}/{total} endpoints returned 200")
print(f"VOICE ROUTE: {'EXISTS' if voice_ok else 'MISSING - CRITICAL BUG'}")
print(f"COGNITO MEMORY: {'WORKING' if results.get('memory_set')==200 and results.get('memory_get')==200 else 'BROKEN'}")
print(f"CHAMBERLAIN AGENTIC: {'WORKING' if results.get('chat')==200 else 'BROKEN'}")
critical = ['health','projects','chat','memory_set','memory_get','insight']
all_critical = all(results.get(k)==200 for k in critical)
print(f"\n{'ALL CRITICAL SYSTEMS GO' if all_critical and voice_ok else 'CRITICAL FAILURES - SEE ABOVE'}")
