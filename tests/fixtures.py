import os
from PIL import Image, ImageDraw
d='tests/fx'; os.makedirs(d,exist_ok=True)
im=Image.new('RGBA',(600,200),(0,0,0,0)); g=ImageDraw.Draw(im)
g.ellipse((20,20,180,180),fill=(12,92,60,255)); g.rectangle((210,60,560,110),fill=(12,92,60,255)); g.rectangle((210,130,420,160),fill=(214,160,50,255)); im.save(d+'/logo.png')
open(d+'/logo.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" onload="window.__xss=1"><script>window.__xss=1</script><rect width="200" height="100" fill="#8b1e3f"/><image href="https://evil.example/x.png" width="1" height="1"/></svg>')
for n,c in [('kantor_bunta.jpg',(90,120,160)),('karyawan.jpg',(160,110,90)),('produk.webp',(90,150,100))]:
    Image.new('RGB',(800,500),c).save(f'{d}/{n}')
import docx
x=docx.Document(); x.add_heading('Profil Lembaga',1); x.add_paragraph('BMT melayani anggota di Bunta.'); x.add_heading('Program Utama',1); x.add_paragraph('Pembiayaan UMKM syariah.',style='List Bullet'); x.save(d+'/materi.docx')
from reportlab.pdfgen import canvas
c=canvas.Canvas(d+'/materi.pdf'); c.drawString(72,750,'Laporan Kinerja Tahunan'); c.drawString(72,730,'Pendapatan naik menurut catatan internal.'); c.showPage(); c.drawString(72,750,'Halaman kedua rencana aksi.'); c.save()
c=canvas.Canvas(d+'/scan.pdf'); c.rect(10,10,100,100); c.save()
