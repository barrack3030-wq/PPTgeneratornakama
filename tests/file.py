# Pastikan index.html juga jalan bila dibuka langsung dari komputer (file://), termasuk worker PDF.
import os
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+os.path.abspath('dist/index.html'))
    pg.get_by_role('button',name='+ CREATE NEW PRESENTATION').click()
    pg.get_by_role('button',name='Upload Document').click()
    pg.locator('input[type=file]').set_input_files('tests/fx/materi.pdf')
    expect(pg.locator('[data-docinfo]')).to_contain_text('berhasil'); pg.reload()
    expect(pg.locator('[data-docinfo]')).to_contain_text('berhasil'); print('file:// OK', errs)
