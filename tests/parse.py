# Uji pembaca jawaban dengan berbagai gaya format AI, lewat UI aplikasi.
import os
from playwright.sync_api import sync_playwright, expect
S='{"slides":[{"title":"Satu","main_message":"Pesan {kurung}"},{"title":"Dua","bullets":["a","b"]},{"title":"Tiga"}]}'
OK={'polos':S,'pagar kode':'Tentu! Berikut hasilnya:\n```json\n'+S+'\n```\nSemoga membantu {ya}.',
 'koma berlebih':'{"slides":[{"title":"A","points":["x",],},{"title":"B"},],}','komentar':'{\n// catatan\n"slides":[{"title":"A"}]}',
 'dibungkus':'{"result":{"presentation":{"slides":[{"judul":"A","poin":["x"]}]}}}','array saja':'[{"title":"A"},{"title":"B"}]',
 'kutip keriting':'{\u201cslides\u201d:[{\u201ctitle\u201d:\u201cA\u201d}]}','contoh lalu jawaban':'Format {"a":1} dipakai.\n'+S}
BAD={'terpotong':S[:60],'bukan json':'Maaf, saya tidak bisa.','tanpa slides':'{"a":1}'}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+os.path.abspath('dist/index.html'))
    btn=lambda t: pg.get_by_role('button',name=t)
    btn('+ CREATE NEW PRESENTATION').click(); pg.get_by_label('Tema presentasi').fill('Uji'); btn('6. Review').click(); btn('GENERATE PRESENTATION PROMPTS').click()
    box=pg.get_by_label('Jawaban JSON dari AI'); fail=0
    for name,text in OK.items():
        box.fill(text)
        try:
            with pg.expect_download(timeout=8000): btn('Download PPTX').click()
            print('PASS',name)
        except Exception: fail+=1; print('FAIL',name, pg.get_by_role('alert').all_inner_texts())
    for name,text in BAD.items():
        box.fill(text); btn('Download PPTX').click(); expect(pg.get_by_role('alert')).to_be_visible(); print('PASS tolak',name,'->',pg.get_by_role('alert').inner_text())
    print('gagal',fail,'error',errs)
