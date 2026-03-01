@echo off
echo Uploading all files to droplet...
set KEY=C:\Users\lesso\.ssh\id_ed25519
set HOST=root@159.203.138.98

echo [1] Uploading backend...
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\main.py %HOST%:/app/backend/app/main.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\models.py %HOST%:/app/backend/app/models.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\memory.py %HOST%:/app/backend/app/memory.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\esticore.py %HOST%:/app/backend/app/esticore.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\nexus.py %HOST%:/app/backend/app/nexus.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\chamberlain.py %HOST%:/app/backend/app/chamberlain.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\vector_store.py %HOST%:/app/backend/app/vector_store.py
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\backend\app\chamberlain_service.py %HOST%:/app/backend/app/chamberlain_service.py
echo Backend files uploaded

echo [2] Uploading frontend...
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\frontend\dist\index.html %HOST%:/app/frontend/dist/index.html
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\frontend\dist\assets\index-haYunLf6.css %HOST%:/app/frontend/dist/assets/index-haYunLf6.css
scp -o StrictHostKeyChecking=no -i %KEY% D:\INSTALLSURE\frontend\dist\assets\index-Bin3C98X.js %HOST%:/app/frontend/dist/assets/index-Bin3C98X.js
echo Frontend files uploaded

echo [3] Restarting service...
ssh -o StrictHostKeyChecking=no -i %KEY% %HOST% "systemctl restart masterbuilder && sleep 3 && systemctl status masterbuilder --no-pager | head -4"

echo [4] Health check...
curl -s http://159.203.138.98/api/health
curl -s http://159.203.138.98/ -o nul -w "Frontend HTTP: %%{http_code}\n"

echo DONE
