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
# Initial site scope: peptide catalog only. Non-peptide chemicals, hormones,
# steroids, tablets, toxins and reconstitution solutions are not imported.
excluded = {'HCG','HMG','EPO','Insulin','Botulinum toxin','Melatonin','AICAR','NAD+','5-amino-1mq','Cerebrolysin','Hyaluronic acid','Lipo-C with vitamins B12','Alprostadil','HGH 191AA(Somatropin）','phosphate buffered saline 无菌水','Benzyl Alcoh 0.9% 抑菌水','Asetic Acid water 0.6% 醋酸水','Dermorphin'}
products = []
current = None
for row in range(2, sheet.nrows):
    cells = sheet.row_values(row)
    name = str(cells[2]).strip()
    if name:
        current = None
        if name in excluded: continue
        clean = ' '.join(name.replace('（',' (').replace('）',')').split())
        slug = re.sub('[^a-z0-9]+','-',clean.lower()).strip('-')
        current = next((p for p in products if p['slug']==slug), None)
        if current is None:
            current = {'name':clean,'slug':slug,'cas':str(cells[5]).strip(),'variants':[], 'sourceRow':row+1}
            products.append(current)
    if current:
        sku = str(cells[1]).removesuffix('.0')
        spec = str(cells[3]).replace('，', ', ').strip()
        current['variants'].append({'sku':sku,'spec':spec,'note':str(cells[6]).strip()})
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
    p['category']='Blends' if '+' in p['name'] or p['name'].startswith('Glow') else 'Peptides'
data={'products':products,'reports':reports,'contact':{'email':'info@vexronpeptides.com','whatsapp':''}}
(ROOT/'source-materials/site-data.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
shutil.copy2(SOURCE/'video/WhatsApp Video 2026-11-12 at 16.13.38.mp4',OUT/'supply-video.mp4')
poster = Path(os.environ.get('SUPPLY_POSTER_PATH', str(OUT/'supply-poster.jpg')))
if poster.resolve() != (OUT/'supply-poster.jpg').resolve():
    shutil.copy2(poster, OUT/'supply-poster.jpg')
print(f'Imported {len(products)} product families, {sum(len(p["variants"]) for p in products)} specifications, {len(reports)} original reports.')
