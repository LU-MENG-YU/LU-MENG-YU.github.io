"""Archive the exact original GitHub site without deleting anything. Python 3 only."""
from pathlib import Path
import hashlib, urllib.request, argparse
ROOT=Path(__file__).resolve().parent
DEST=ROOT/'legacy'/'original'
COMMIT='044e6e7e8019e5002bfd45ccc8245c1411dda68d'
FILES={'2048.html':'4df9f40cb62c5ffee54a6e8e2abdf048aa12ac83','NeonShooter.html':'e26405efa53486c986c29464fc63c8888611980e','PBEG.html':'2d5ee4746b0a99d7e0af458064a6f38d91d01b30','envelopelottery.html':'d0cdd16cb58f9828afb9c2aafc8fcaf98155b1f5','index.html':'265cd794a888121c52b38d182daafad6e88040b3','project1.html':'17e8a1ef5e7403d3de06cbe48a0ef363445570fe','script.js':'8daa071882eb5e2dedfd6e1a3d0f73e865818e49','styles.css':'414d8090dab8ae4b5b6518ddeade9e86959b16d2'}
def sha(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def migrate(online=False):
    DEST.mkdir(parents=True,exist_ok=True)
    missing=[]
    for name,expected in FILES.items():
        dest=DEST/name
        if dest.is_file():
            candidate = dest.read_bytes()
            if expected not in {sha(candidate), sha(candidate.replace(b'\r\n', b'\n')), sha(candidate.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n'))}:
                raise RuntimeError(f'Archive has unexpected content: {dest}; will not overwrite.')
            continue
        b=None
        local=ROOT/name
        if local.is_file():
            candidate=local.read_bytes()
            for variant in (candidate,candidate.replace(b'\r\n',b'\n')):
                if sha(variant)==expected:b=variant;break
        if b is None and online:
            url=f'https://raw.githubusercontent.com/LU-MENG-YU/LU-MENG-YU.github.io/{COMMIT}/{name}'
            with urllib.request.urlopen(url,timeout=20) as response:b=response.read()
        if b is None:missing.append(name);continue
        if sha(b)!=expected:raise RuntimeError(f'Blob SHA mismatch: {name}')
        dest.write_bytes(b);print('Archived',name)
    if missing:raise RuntimeError('Missing original files: '+', '.join(missing)+'. Run python migrate_legacy.py --online or overlay package on original checkout.')
    print('All 8 original Git blobs verified.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--online',action='store_true');p.add_argument('--clean-root',action='store_true',help='Remove only byte-verified old root files after successful archive.');a=p.parse_args();migrate(a.online)
    if a.clean_root:
        for name,expected in FILES.items():
            local=ROOT/name
            if not local.is_file():continue
            b=local.read_bytes()
            if sha(b)==expected or sha(b.replace(b'\r\n',b'\n'))==expected:
                local.unlink();print('Removed verified duplicate:',name)
            else:print('Preserved modified file:',name)
