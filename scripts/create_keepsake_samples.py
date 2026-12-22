"""Create fictional public keepsake examples, never journal data.
Run with the bundled Python runtime (Pillow, NumPy, reportlab).
"""
from pathlib import Path
import json
import math
import re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'docs/memory-room.html').read_text()
PATHS = re.findall(r"^'(M[^']+)'", HTML, re.M)
FRACTIONS = json.loads(re.search(r'const SLOT_FRACTIONS = (\[.*?\]);', HTML, re.S).group(1))
PALETTE = ['#f3ca52', '#ab81d5', '#80c76b', '#e56558', '#6ca9e9']
FONT_DIR = Path('/System/Library/Fonts/Supplemental')


def sample_path(data):
    tokens = re.findall(r'[MCLZ]|-?\d+(?:\.\d+)?', data)
    i = 0
    points = []
    x = y = 0
    origin = None
    while i < len(tokens):
        command = tokens[i]
        i += 1
        if command in ('M', 'L'):
            x, y = map(float, tokens[i:i+2])
            i += 2
            points.append((x, y))
            if command == 'M':
                origin = (x, y)
        elif command == 'Z':
            points.append(origin)
        elif command == 'C':
            x1, y1, x2, y2, x3, y3 = map(float, tokens[i:i+6])
            i += 6
            for k in range(1, 401):
                t = k / 400
                u = 1 - t
                points.append((u**3*x + 3*u*u*t*x1 + 3*u*t*t*x2 + t**3*x3,
                               u**3*y + 3*u*u*t*y1 + 3*u*t*t*y2 + t**3*y3))
            x, y = x3, y3
    lengths = [0]
    for a, b in zip(points, points[1:]):
        lengths.append(lengths[-1] + math.dist(a, b))
    def at(fraction):
        target = lengths[-1] * fraction
        k = min(np.searchsorted(lengths, target, side='right'), len(points)-1)
        k = max(1, k)
        weight = (target - lengths[k-1]) / (lengths[k] - lengths[k-1] or 1)
        return tuple(points[k-1][q] + (points[k][q]-points[k-1][q])*weight for q in (0, 1))
    return points, at


GEOMETRY = [sample_path(data) for data in PATHS]
POSITIONS = [at(f) for (_, at), fractions in zip(GEOMETRY, FRACTIONS) for f in fractions]


def font(size, serif=False, italic=False):
    name = 'Georgia Italic.ttf' if italic else 'Georgia.ttf' if serif else 'Arial.ttf'
    return ImageFont.truetype(str(FONT_DIR / name), size)


def text_center(draw, text, y, size, color, serif=False, italic=False):
    draw.text((540, y), text, font=font(size, serif, italic), fill=color, anchor='mm')


def make_image(height):
    width = 1080
    yy, xx = np.mgrid[0:height, 0:width]
    glow = np.exp(-((xx-540)**2/(580**2)+(yy-height*.48)**2/(height*.4)**2))
    colors = np.array([218, 234, 244]) + glow[:, :, None] * np.array([17, 15, 10])
    image = Image.fromarray(colors.astype('uint8'), 'RGB').convert('RGBA')
    draw = ImageDraw.Draw(image)
    story = height > 1080
    text_center(draw, 'MY LITTLE MEMORY COLLECTION', int(height*(.23 if story else .17)),
                16, '#426b87')
    text_center(draw, 'Goodbye, 2026.', int(height*(.31 if story else .285)),
                76, '#24475f', serif=True, italic=True)
    scale = 1.48
    left = (width-620*scale)/2
    top = height*(.44 if story else .42)
    for points, _ in GEOMETRY:
        line = [(round(left+x*scale), round(top+y*scale)) for x, y in points]
        draw.line(line, fill='#ffffff', width=round(46*scale), joint='curve')
        draw.line(line, fill='#bfdce8', width=round(44*scale), joint='curve')
        for p in (line[0], line[-1]):
            rr = 22*scale
            draw.ellipse((p[0]-rr, p[1]-rr, p[0]+rr, p[1]+rr), fill='#bfdce8')
    for index, (x, y) in enumerate(POSITIONS):
        cx, cy = left+x*scale, top+y*scale
        radius = 21*scale
        color = PALETTE[(index*3+index//10)%5]
        base = np.array(tuple(int(color[j:j+2],16) for j in (1,3,5)))
        size = int(math.ceil(radius*2+8))
        sy, sx = np.mgrid[0:size,0:size]
        nx, ny = (sx-size/2)/radius, (sy-size/2)/radius
        distance = np.sqrt(nx*nx+ny*ny)
        spec = np.exp(-((nx+.34)**2+(ny+.43)**2)/.055)
        shade = np.clip(.93-.36*distance+.2*(-nx-ny), .25, 1)
        rgb = base[None,None,:]*shade[:,:,None]+spec[:,:,None]*130
        rgba = np.zeros((size,size,4),dtype='uint8')
        rgba[:,:,:3] = np.clip(rgb,0,255)
        rgba[:,:,3] = (np.clip((1-distance)*radius,0,1)*255).astype('uint8')
        orb = Image.fromarray(rgba,'RGBA')
        image.alpha_composite(orb,(round(cx-size/2),round(cy-size/2)))
    draw = ImageDraw.Draw(image)
    text_center(draw, '20 little memories, made of me.', int(height*(.69 if story else .79)),
                19, '#416d88')
    text_center(draw, 'some growing. some letting go. all a part of me.',
                int(height*(.73 if story else .85)), 22, '#4e7088', serif=True, italic=True)
    text_center(draw, 'FICTIONAL SAMPLE - NO PERSONAL ANSWERS', int(height*.91),
                14, '#426b87')
    return image.convert('RGB')


if __name__ == '__main__':
    sample_dir = ROOT / 'docs/samples'
    sample_dir.mkdir(parents=True, exist_ok=True)
    square = make_image(1080)
    square.save(sample_dir / 'goodbye-2026-sample.png')
    story = make_image(1920)
    story.save(sample_dir / 'goodbye-2026-sample-story.jpg', quality=96)
    pdf_path = ROOT / 'output/pdf/goodbye-2026-sample.pdf'
    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    pdf = canvas.Canvas(str(pdf_path), pagesize=(540,960))
    pdf.setTitle('Goodbye, 2026 - Fictional Keepsake Sample')
    pdf.setAuthor('The Memory Room')
    pdf.drawImage(ImageReader(story), 0, 0, width=540, height=960)
    pdf.showPage()
    pdf.save()
    print('Created fictional square image and portrait sample PDF.')

# Version 1.6: full private Q&A PDF, plus a single explicitly chosen share excerpt.
if __name__ == '__main__':
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.lib.colors import HexColor
    from reportlab.lib.utils import simpleSplit

    questions = json.loads(re.search(r'const QUESTIONS = (\[.*?\]);', HTML, re.S).group(1))
    answers = [
        'I gained the courage to ask for help. One evening I finally told a friend that I was overwhelmed. Nothing dramatic changed overnight, but I stopped feeling I had to carry the year alone.\n\nThat conversation is one of the things I want to remember.',
        'I chose to begin before I felt ready. I am proud that I gave myself a chance.',
        'I went on my first solo weekend trip. I learned that I enjoy my own company more than I expected.',
        'I discovered that I can be patient with beginners, including myself.',
        'I felt most like myself while cooking dinner for friends, with the windows open and music playing.',
        'I learned that I need unhurried mornings and relationships where I can speak honestly.',
        'I became better at saying no without writing a long explanation.',
        'A kind colleague and our weekly walks helped me find perspective.',
        'A cancelled plan gave me a quiet afternoon that became the start of a new painting habit.',
        'I want to keep the habit of noticing one ordinary good thing every day.',
        'I lost some free time and the feeling that everything could happen at once.',
        'I slowly lost touch with an old hobby because I never put it on the calendar.',
        'I missed the ease of a friendship that changed when we moved to different cities.',
        'I put off a class I wanted to take because I was afraid of being the oldest beginner.',
        'I gave up one project so I could protect my sleep and show up for my family.',
        'Saying yes too quickly often left me with too little time for the things I had already chosen.',
        'Comparing my everyday life to someone else\'s highlights repeatedly drained me.',
        'I became more willing to ask what a loss was teaching me instead of rushing to replace it.',
        'I want to release the need to be impressive and reclaim time to make things just for fun.',
        'I want to pause before making promises and leave more empty space in my week.',
        'My curiosity stayed with me, even in the weeks when my energy was low.',
        'I wanted to keep treating people gently and doing what I said I would do.',
        'I started believing that consistency can look small and still matter.',
        'Being the busiest person in the room stopped feeling important.',
        'I know I want meaningful work, enough rest, and a life with room for people I love.',
        'The biggest lesson was that asking for support is part of being capable.',
        'I am less certain about my plans and more certain about what I value.',
        'Time with people I can be myself around matters most because it makes everything else feel lighter.',
        'I want to live at a pace that lets me notice my own life while it is happening.',
        'Dear 2027 me: keep making room for the little things. You do not have to earn every quiet moment.',
    ]
    answers = answers[:10] + answers[20:]
    sample_dir = ROOT / 'docs/samples'
    (sample_dir / 'fictional-journal.json').write_text(json.dumps(
        {'questions': questions, 'answers': answers}, ensure_ascii=False, indent=2))

    image = Image.new('RGB', (1080, 1080), '#deedf6')
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((48, 48, 1032, 1032), radius=46, fill='#eaf5fa', outline='#ffffff', width=2)
    draw.rounded_rectangle((55, 55, 1025, 1025), radius=40, outline='#f6fdff', width=1)
    draw.text((104, 150), 'A LITTLE PIECE OF MY 2026', font=font(17), fill='#486b83')
    circle_size = 108
    sy, sx = np.mgrid[0:circle_size, 0:circle_size]
    nx, ny = (sx-circle_size/2)/52, (sy-circle_size/2)/52
    distance = np.sqrt(nx*nx+ny*ny)
    spec = np.exp(-((nx+.34)**2+(ny+.43)**2)/.055)
    rgb = np.array([243,202,82])[None,None,:] * np.clip(.93-.36*distance+.2*(-nx-ny),.25,1)[:,:,None] + spec[:,:,None]*130
    orb = np.zeros((circle_size,circle_size,4), dtype='uint8')
    orb[:,:,:3] = np.clip(rgb,0,255)
    orb[:,:,3] = (np.clip((1-distance)*52,0,1)*255).astype('uint8')
    image = image.convert('RGBA')
    image.alpha_composite(Image.fromarray(orb,'RGBA'),(826,111))
    draw = ImageDraw.Draw(image)
    def wrapped(text, size, width, serif=True):
        lines = []
        for paragraph in text.split('\n'):
            line = ''
            for char in paragraph:
                if line and draw.textlength(line+char,font=font(size,serif))>width:
                    split=line.rfind(' ')
                    if split>=0 and line[:split+1].strip():
                        lines.append(line[:split+1]);line=line[split+1:]
                    else:
                        lines.append(line);line=''
                line += char
            lines.append(line)
        return lines
    y=285
    for line in wrapped(questions[1],32,745):
        draw.text((104,y),line,font=font(32,True),fill='#24475f');y+=43
    y+=52
    for line in wrapped(answers[1],50,858):
        draw.text((104,y),line,font=font(50,True),fill='#24475f');y+=67
    draw.text((104,985),'Goodbye, 2026.',font=font(25,True,True),fill='#486b83')
    draw.text((974,985),'FICTIONAL SAMPLE / G02',font=font(14),fill='#486b83',anchor='ra')
    image.convert('RGB').save(sample_dir/'goodbye-2026-sample.png')

    pdfmetrics.registerFont(TTFont('MemoryGeorgia',str(FONT_DIR/'Georgia.ttf')))
    pdfmetrics.registerFont(TTFont('MemoryArial',str(FONT_DIR/'Arial.ttf')))
    pdf_path=ROOT/'output/pdf/goodbye-2026-sample.pdf'
    pdf=canvas.Canvas(str(pdf_path),pagesize=(540,960))
    pdf.setTitle('Goodbye, 2026 - Full Private Journal - Fictional Sample')
    pdf.drawImage(ImageReader(story),0,0,width=540,height=960)
    pdf.showPage()
    page=0
    def begin_page():
        global page
        page+=1
        pdf.setPageSize((540,764))
        pdf.setFillColor(HexColor('#fff9ef'));pdf.rect(0,0,540,764,fill=1,stroke=0)
        pdf.setFillColor(HexColor('#947387'));pdf.setFont('MemoryArial',7.5)
        pdf.drawString(54,725,'GOODBYE, 2026 / MY PRIVATE YEARBOOK / FICTIONAL SAMPLE')
        pdf.setStrokeColor(HexColor('#d9c9c4'));pdf.line(54,711,486,711)
        pdf.drawString(54,27,'FICTIONAL SAMPLE / PRIVATE JOURNAL / PAGE '+str(page))
        return 684
    y=begin_page()
    for index,(question,answer) in enumerate(zip(questions,answers)):
        qlines=simpleSplit(question,'MemoryGeorgia',16,432)
        if y-(len(qlines)*21.5+70)<60:
            pdf.showPage();y=begin_page()
        label=['G','S'][index//10]+str(index%10+1).zfill(2)
        pdf.setFont('MemoryArial',8);pdf.setFillColor(HexColor('#9b6b85'))
        pdf.drawString(54,y,label);y-=19
        pdf.setFont('MemoryGeorgia',16);pdf.setFillColor(HexColor('#3a2f42'))
        for line in qlines:pdf.drawString(54,y,line);y-=21.5
        y-=11
        for paragraph in answer.split('\n'):
            for line in simpleSplit(paragraph,'MemoryArial',12,432) or ['']:
                if y-18<60:
                    pdf.showPage();y=begin_page()
                    pdf.setFont('MemoryArial',8);pdf.setFillColor(HexColor('#9b6b85'))
                    pdf.drawString(54,y,label+' / CONTINUED');y-=23
                pdf.setFont('MemoryArial',12);pdf.setFillColor(HexColor('#554a58'))
                pdf.drawString(54,y,line);y-=18
        y-=27
    pdf.showPage();pdf.save()
    print('Updated samples: one selected share card; full 20-question private PDF.')
