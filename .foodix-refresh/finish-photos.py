import csv
import json
from pathlib import Path
from PIL import Image, ImageOps

register = Path('docs/menu-photos.csv')
work = Path('.foodix-refresh')
originals = Path('C:/Users/WW/.codex/generated_images/01a24a12-c288-74d0-afba-4896110d71f1')
prefixes = dict(zip(
    [1002,1003,1004,1005,1006,1007,1008,1009,1010,1012,1013,1015,1016,1017,1018,1019,1020,1021,1022,1023,1024,1025,1026,1027,1028,1029,1030],
    '84acde fa3aeb c0f6e1 3d9945 778ef9 fb85b4 870a50 1b0697 b0fb53 deadd3 3e4bd6 854db4 495571 37c9e8 505913 ef7148 a92f38 f5876b 3fba93 e31fd0 033b94 90c6ee 34f706 ff292b 34fcb3 1314b7 fc5a5e'.split()
))
rows = list(csv.DictReader(register.read_text(encoding='utf-8-sig').splitlines()))
changed = []
for row in rows:
    if row['status'] == 'Foodix generated photograph':
        continue
    dish_id = int(row['foodix_id'])
    record = work / f'{dish_id}.json'
    if record.is_file():
        data = json.loads(record.read_text(encoding='utf-8-sig'))
        assert data['name'] == row['dish']
        source = Path(data['path'])
        prompt = data['prompt']
    elif dish_id in prefixes:
        source, = originals.glob('exec-' + prefixes[dish_id] + '*.png')
        prompt = 'Single original photorealistic restaurant menu photograph, horizontal 4:3. Warm neutral tabletop, simple cream stoneware or clear glass appropriate to the dish, natural window light, close appetizing three-quarter overhead composition showing the whole serving. No lettering, logos, watermarks or people. Sri Lankan restaurant dish: ' + row['dish'] + '.'
        if dish_id == 1015:
            prompt += ' Baked lasagne slice with distinct flat pasta layers, chicken ragu and browned cheese.'
    else:
        continue
    with Image.open(source) as img:
        ImageOps.fit(img.convert('RGB'), (800,600), method=Image.Resampling.LANCZOS).save(f'frontend/public/images/menu/{dish_id}.webp', quality=83, method=5)
    row.update(status='Foodix generated photograph',imagegen_prompt=prompt,original_title='',author='',source='',license='',license_url='')
    changed.append(dish_id)
with register.open('w',encoding='utf-8',newline='') as out:
    writer = csv.DictWriter(out, fieldnames=rows[0])
    writer.writeheader()
    writer.writerows(rows)
print('Installed', changed)
