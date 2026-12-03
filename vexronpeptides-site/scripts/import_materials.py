import json, re, shutil, os
from pathlib import Path
import xlrd
from pypdf import PdfReader
import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path('/Users/qianyunchen/Downloads/独立站信息')
OUT = ROOT / 'dist/assets'
(OUT / 'reports').mkdir(parents=True, exist_ok=True)
catalog = ROOT / 'source-materials/catalog-source.xls'
if not catalog.exists():
    shutil.copy2(SOURCE / '产品功效表 .xls', catalog)
sheet = xlrd.open_workbook(catalog).sheet_by_index(0)
# Site scope: the first sheet only. The oil (油剂) and tablet (片剂) sheets
# (anabolic steroids, SARMs, prescription drugs, DNP) are not imported, and
# neither are the prescription / controlled items below from the first sheet.
excluded = {'HCG','HMG','EPO','Insulin','Botulinum toxin','Alprostadil','HGH 191AA(Somatropin）','Dermorphin'}
# Display names and categories for non-peptide rows of the first sheet.
renamed = {'5-amino-1mq':'5-Amino-1MQ','Hyaluronic acid':'Hyaluronic Acid','Lipo-C with vitamins B12':'Lipo-C with Vitamin B12',
           'phosphate buffered saline 无菌水':'Phosphate-Buffered Saline (Sterile Water)',
           'Benzyl Alcoh 0.9% 抑菌水':'Bacteriostatic Water (0.9% Benzyl Alcohol)','Asetic Acid water 0.6% 醋酸水':'Acetic Acid Water 0.6%'}
categories = {'AICAR':'Research compounds','Melatonin':'Research compounds','NAD+':'Research compounds','5-Amino-1MQ':'Research compounds',
              'Hyaluronic Acid':'Research compounds','Lipo-C with Vitamin B12':'Research compounds','Cerebrolysin':'Peptides',
              'Phosphate-Buffered Saline (Sterile Water)':'Reconstitution supplies','Bacteriostatic Water (0.9% Benzyl Alcohol)':'Reconstitution supplies',
              'Acetic Acid Water 0.6%':'Reconstitution supplies'}
def parse_price(cell):
    # 'Retail Price($) <10kits', USD per kit; reconstitution waters are written as '1/ boxes: $5/box'.
    if isinstance(cell, float): value = cell
    else:
        m = re.search(r'\$\s*(\d+(?:\.\d+)?)\s*/\s*box', str(cell)); assert m, cell; value = float(m.group(1))
    assert value > 0, cell
    return int(value) if value == int(value) else value
products = []
current = None
for row in range(2, sheet.nrows):
    cells = sheet.row_values(row)
    name = str(cells[2]).strip()
    if name:
        current = None
        if name in excluded: continue
        clean = renamed.get(name) or ' '.join(name.replace('（',' (').replace('）',')').split())
        slug = re.sub('[^a-z0-9]+','-',clean.lower()).strip('-')
        current = next((p for p in products if p['slug']==slug), None)
        if current is None:
            current = {'name':clean,'slug':slug,'cas':str(cells[5]).strip(),'variants':[], 'sourceRow':row+1}
            products.append(current)
    if current:
        sku = str(cells[1]).removesuffix('.0').replace(' ', '')
        if sku:
            spec = ' '.join(str(cells[3]).replace('，', ', ').split())
            current['variants'].append({'sku':sku,'spec':spec,'note':str(cells[6]).strip(),'price':parse_price(cells[4])})
reports=[]
for info in json.loads((ROOT/'source-materials/drive-coa-index.json').read_text()):
    source=SOURCE/'Coa'/info['name']
    assert source.stat().st_size == info['size'], source.name
    text=PdfReader(source).pages[0].extract_text()
    def match(pattern):
        m=re.search(pattern,text,re.S)
        return ' '.join(m.group(1).split()) if m else ''
    code=source.stem.split(' ')[-1]
    filename=source.name.replace(' ','-')
    shutil.copy2(source,OUT/'reports'/filename)
    report={'sku':code,'id':match(r'Search Code:\s*(\S+)'),'client':match(r'Client:\s*(.*?)Accession'), 'sample':match(r'Product:\s*(.*?)Purity:'),'purity':match(r'Purity:\s*([\d.]+%)'),'identity':match(r'Identity \(LC-MS\)\s*(.*?)Purity \(HPLC'), 'lot':match(r'Lot:\s*(.*?)Sample Summary'), 'reported':match(r'Reported:\s*([\d/]+)'), 'file':'/assets/reports/'+filename,'driveUrl':info['url']}
    reports.append(report)
    if code=='BC10':
        pdfium.PdfDocument(str(source))[0].render(scale=1.3).to_pil().save(OUT/'report-preview.png')
for p in products:
    p['reports']=[r['id'] for r in reports if r['sku'] in [v['sku'] for v in p['variants']]]
    p['category']=categories.get(p['name']) or ('Blends' if '+' in p['name'] or p['name'].startswith('Glow') else 'Peptides')
data={'products':products,'reports':reports,'contact':{'email':'info@vexronpeptides.com','whatsapp':'+852 5438 8042'}}
(ROOT/'source-materials/site-data.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
shutil.copy2(SOURCE/'video/WhatsApp Video 2026-11-12 at 16.13.38.mp4',OUT/'supply-video.mp4')
poster = Path(os.environ.get('SUPPLY_POSTER_PATH', str(OUT/'supply-poster.jpg')))
if poster.resolve() != (OUT/'supply-poster.jpg').resolve():
    shutil.copy2(poster, OUT/'supply-poster.jpg')
print(f'Imported {len(products)} product families, {sum(len(p["variants"]) for p in products)} specifications, {len(reports)} original reports.')
