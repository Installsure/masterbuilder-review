import sys
sys.stdout.reconfigure(encoding='utf-8')
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
exec(open('gen_fixtures.py', encoding='utf-8').read())
