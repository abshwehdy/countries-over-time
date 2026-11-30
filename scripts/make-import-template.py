import json, re, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter

import os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
demo = json.load(open(root + 'data/demo.json'))
src = open(root + 'lib/import.ts').read()

# columns, in the same order as TEMPLATE_COLUMNS
cols = ['Title','Date','Date precision','Date label','Short description','Full description','Disputed points',
        'Period','Category','Location','People involved','Keywords']
for i in range(1, 6):
    cols += [f'Source {i} title', f'Source {i} URL', f'Source {i} type', f'Source {i} publisher', f'Source {i} date']
cols += ['Image URL','Image caption','Image credit','Verification','Status','Featured','Editorial notes','Source notes']
helps = dict(re.findall(r"header: '([^']+)'(?:, required: true)?, help: '([^']+)'", src))
for i in range(1, 6):
    for k, v in [('title','Title of the reference.'),('URL','Full link starting with https://'),
                 ('type','Academic, News, Official document, UN document, Book, Archive, Multimedia or Other.'),
                 ('publisher','Publisher, institution or author.'),('date','Publication date (optional).')]:
        helps[f'Source {i} {k}'] = v

periods = [p['name'] for p in sorted(demo['periods'], key=lambda p: p['display_order'])]
categories = [c['name'] for c in demo['categories']]
LISTS = {
  'Date precision': ['exact','month','year','approximate'],
  'Period': periods, 'Category': categories,
  'Source type': ['Academic','News','Official document','UN document','Book','Archive','Multimedia','Other'],
  'Verification': ['verified','needs review','placeholder'],
  'Status': ['draft','published'], 'Featured': ['yes','no'],
}

F = 'Arial'
head_font = Font(name=F, bold=True, color='FFFFFF', size=10)
req_fill = PatternFill('solid', fgColor='9B2C2C')
head_fill = PatternFill('solid', fgColor='1A1C1E')
src_fill = PatternFill('solid', fgColor='2F5D8A')
int_fill = PatternFill('solid', fgColor='5F5E5A')
body = Font(name=F, size=10)
ex_font = Font(name=F, size=10, italic=True, color='72767C')
thin = Side(style='thin', color='E2E2DE')

wb = Workbook()
ws = wb.active
ws.title = 'Events'
for ci, h in enumerate(cols, 1):
    c = ws.cell(row=1, column=ci, value=h + (' *' if h in ('Title','Date') else ''))
    c.font = head_font
    c.fill = req_fill if h in ('Title','Date') else src_fill if h.startswith('Source ') and 'notes' not in h else int_fill if h in ('Editorial notes','Source notes') else head_fill
    c.alignment = Alignment(vertical='center', wrap_text=True)
    width = 44 if h in ('Short description','Full description','Disputed points') else 34 if h == 'Title' else 30 if h.endswith('URL') or h in ('People involved','Editorial notes','Source notes','Period') else 22 if h.endswith('title') or h.endswith('publisher') or h in ('Keywords','Location','Date label','Image caption','Image credit') else 16
    ws.column_dimensions[get_column_letter(ci)].width = width
ws.row_dimensions[1].height = 32
ws.freeze_panes = 'C2'

examples = [
  {'Title':'EXAMPLE: Independence of the United Kingdom of Libya','Date':'24/12/1951','Date precision':'exact',
   'Short description':'King Idris I proclaimed the independence of the United Kingdom of Libya, a federation of Tripolitania, Cyrenaica and Fezzan.',
   'Full description':'Libya was the first country to achieve independence through a decision of the United Nations General Assembly.',
   'Period':'The Kingdom of Libya','Category':'Constitutional','Location':'Benghazi',
   'People involved':'King Idris I; National Assembly of Libya; United Nations','Keywords':'independence; monarchy',
   'Source 1 title':'General Assembly resolution 289 (IV)','Source 1 URL':'https://undocs.org/A/RES/289(IV)','Source 1 type':'UN document',
   'Source 1 publisher':'United Nations General Assembly','Source 1 date':'21/11/1949',
   'Verification':'needs review','Status':'draft','Featured':'no','Editorial notes':'Rows whose title starts with "EXAMPLE:" are never imported.'},
  {'Title':'EXAMPLE: Ottoman capture of Tripoli','Date':'c. 1551','Date label':'August 1551',
   'Short description':'Ottoman forces took Tripoli from the Knights of St John.','Category':'Military','Location':'Tripoli',
   'People involved':'Ottoman Empire; Turgut Reis; Knights of St John',
   'Verification':'needs review','Editorial notes':'Period left blank: it is chosen from the date. No sources yet: the import shows a warning.'},
]
for ri, ex in enumerate(examples, 2):
    for ci, h in enumerate(cols, 1):
        c = ws.cell(row=ri, column=ci, value=ex.get(h))
        c.font = ex_font
        c.alignment = Alignment(vertical='top', wrap_text=True)

# keep dates as text so Excel doesn't reinterpret them
for ci, h in enumerate(cols, 1):
    if h == 'Date' or h.endswith(' date'):
        for r in range(2, 2001):
            ws.cell(row=r, column=ci).number_format = '@'
for r in range(4, 2001):
    for ci in range(1, len(cols) + 1):
        ws.cell(row=r, column=ci).font = body

# Lists sheet + dropdowns
ls = wb.create_sheet('Lists')
for ci, (name, values) in enumerate(LISTS.items(), 1):
    ls.cell(row=1, column=ci, value=name).font = Font(name=F, bold=True, size=10)
    for ri, v in enumerate(values, 2):
        ls.cell(row=ri, column=ci, value=v).font = body
    ls.column_dimensions[get_column_letter(ci)].width = 38 if name == 'Period' else 20
def dv_for(listname, header):
    li = list(LISTS).index(listname) + 1
    L = get_column_letter(li)
    dv = DataValidation(type='list', formula1=f"=Lists!${L}$2:${L}${len(LISTS[listname]) + 1}", allow_blank=True, showErrorMessage=False)
    dv.promptTitle = header[:32]
    dv.prompt = 'Pick from the list, or leave blank.'
    ws.add_data_validation(dv)
    ci = cols.index(header) + 1
    dv.add(f'{get_column_letter(ci)}2:{get_column_letter(ci)}2000')
for h in ['Date precision','Period','Category','Verification','Status','Featured']:
    dv_for(h, h)
for i in range(1, 6):
    dv_for('Source type', f'Source {i} type')

# Instructions sheet (first)
ins = wb.create_sheet('Instructions', 0)
ins.column_dimensions['A'].width = 24
ins.column_dimensions['B'].width = 96
rows = [
  ('Libya Over Time – event import template', None),
  (None, None),
  ('How to use', 'Fill in the "Events" sheet: one row per event. Then go to the admin dashboard → Import and upload this file (.xlsx) or a CSV export of the Events sheet.'),
  ('Required', 'Only the red columns (Title *, Date *) are required. Leave anything else blank if you do not have it.'),
  ('Example rows', 'The grey rows starting with "EXAMPLE:" show the format. They are never imported, so you can leave or delete them.'),
  ('Lists', 'Columns with a drop-down (period, category, source type, verification, status) take their values from the "Lists" sheet.'),
  ('Several values', 'People involved: separate with semicolons (;), e.g.  King Idris I; National Assembly of Libya. Keywords: semicolons or commas.'),
  ('Sources', 'Up to five sources per row (blue columns). More can be added later in the dashboard.'),
  ('Dates', 'Accepted: 1951 · 1951-12 · 1951-12-24 · 24/12/1951 (day first) · December 1951 · 24 December 1951 · c. 1551. Date precision is worked out from the date unless you fill it in.'),
  ('Checking', 'Nothing is saved until you check the preview and click Import. Rows with errors are shown in red and left out; rows that look like duplicates can be skipped.'),
  ('Drafts', 'Rows with no Status are imported as drafts by default, so you can review them before publishing.'),
  ('Internal columns', 'Editorial notes and Source notes (dark grey) are never shown publicly.'),
  (None, None),
  ('Column', 'What to enter'),
] + [(h + (' *' if h in ('Title','Date') else ''), helps.get(h, '')) for h in cols]
for ri, (a, b) in enumerate(rows, 1):
    ca, cb = ins.cell(row=ri, column=1, value=a), ins.cell(row=ri, column=2, value=b)
    ca.font = Font(name=F, bold=True, size=14 if ri == 1 else 10)
    cb.font = body
    cb.alignment = Alignment(wrap_text=True, vertical='top')
    ca.alignment = Alignment(vertical='top')
    if a == 'Column':
        ca.font = cb.font = Font(name=F, bold=True, size=10, color='FFFFFF')
        ca.fill = cb.fill = head_fill
wb.active = 0
wb.save(root + 'public/import-template.xlsx')

# CSV version: header + one example row
import csv
with open(root + 'public/import-template.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f)
    w.writerow(cols)
    w.writerow([examples[0].get(h, '') for h in cols])
print('ok', len(cols), 'columns')
