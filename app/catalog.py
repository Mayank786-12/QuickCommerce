import re
# Synthetic DEMO data, not real products or reviews.
rows = [
 ("p1","AeroRun Lite","Footwear","Strider",89,4.4,"👟","running shoes, 240 g, 8 mm drop",["Light and breathable","Sole wears quickly"]),
 ("p2","TrailMax 2","Footwear","Peak",129,4.6,"👟","trail running shoes, grippy, water resistant",["Great grip","Runs small"]),
 ("p3","Hush ANC","Electronics","Sonic",179,4.7,"🎧","travel headphones, noise cancelling, 35 h battery",["Superb on flights","Bulky case"]),
 ("p4","PocketBuds","Electronics","Sonic",59,4.1,"🎧","wireless earbud headphones, 24 h battery",["Good value","Weak calls in wind"]),
 ("p5","SlateBook 14","Electronics","Nimbus",899,4.5,"💻","laptop, 16 GB RAM, 512 GB SSD, 1.3 kg",["Very portable","Few ports"]),
 ("p6","ForgeBook 15","Electronics","Forge",1099,4.3,"💻","laptop, 32 GB RAM, 1 TB SSD, 2.1 kg",["Fast","Fan noise"]),
 ("p7","BrewGo","Home appliances","Casa",49,4.2,"☕","compact coffee maker",["Easy to clean","Small cup size"]),
 ("p8","Commuter Pack","Accessories","Peak",69,4.8,"🎒","backpack, 22 L, padded computer sleeve, gift",["Well organised","No rain cover"]),
 ("p9","Everyday Tee","Fashion","Loom",19,4.0,"👕","cotton t-shirt",["Soft fabric","Shrinks slightly"]),
]
PRODUCTS = [dict(zip("id name category brand price rating image description reviews".split(), r)) for r in rows]
EXTRA = '''name|category|brand|price|rating|emoji|description
CityStep|Footwear|Loom|55|4.2|👟|casual sneakers for walking
Summit Boot|Footwear|Peak|140|4.5|🥾|waterproof hiking boots
FlexSlide|Footwear|Strider|25|4.0|🩴|comfortable home slippers sandals
Nova X5|Electronics|Nimbus|349|4.4|📱|smartphone, 50 MP camera, 5000 mAh battery
Nova Lite|Electronics|Nimbus|199|4.1|📱|budget smartphone, 6.5 inch screen
PulseFit|Electronics|Sonic|99|4.3|⌚|fitness smartwatch, heart rate, GPS
BoomCube|Electronics|Sonic|45|4.5|🔊|portable bluetooth speaker, water resistant
PlayPad|Electronics|Forge|49|4.4|🎮|wireless gaming controller
ClickPro|Electronics|Forge|29|4.3|🖱️|wireless mouse for office work
SnapShot|Electronics|Nimbus|499|4.6|📷|mirrorless camera, 24 MP
AirChef|Home appliances|Casa|119|4.6|🍟|air fryer, 5 L, kitchen
BlendGo|Home appliances|Casa|39|4.1|🥤|blender for smoothies, kitchen
DustBot|Home appliances|Casa|229|4.2|🤖|robot vacuum cleaner
CoolBreeze|Home appliances|Casa|35|3.9|🌀|table fan
RainShell|Fashion|Peak|75|4.4|🧥|waterproof rain jacket
BlueFit|Fashion|Loom|45|4.2|👖|slim fit denim jeans
WarmHood|Fashion|Loom|39|4.5|🧥|cotton hoodie sweatshirt, winter
ShadeOne|Accessories|Loom|29|4.1|🕶️|polarised sunglasses
TimeClassic|Accessories|Strider|85|4.3|⌚|analog wrist watch, gift
HydraSteel|Accessories|Peak|22|4.7|🍶|steel water bottle, 750 ml
RollAway|Accessories|Peak|110|4.4|🧳|cabin suitcase for travel'''
for i, line in enumerate(EXTRA.split("\n")[1:], 10):
    n, c, b, price, rating, img, d = line.split("|")
    PRODUCTS.append(dict(id=f"p{i}", name=n, category=c, brand=b, price=int(price), rating=float(rating), image=img, description=d, reviews=[]))
SYNONYMS = {"sneaker": "shoe", "phone": "smartphone", "mobile": "smartphone", "earphone": "headphone", "earbud": "headphone",
            "notebook": "laptop", "bag": "backpack", "tshirt": "shirt", "cloth": "fashion", "clothe": "fashion", "trip": "travel", "kitchen": "kitchen"}
STOP = set("a an the me i for of to and or under below over above good best find show suggest recommend which with what is are these two compare between".split())

def words(t):
    return {SYNONYMS.get(w.rstrip("s"), w.rstrip("s")) for w in re.findall(r"[a-z]+", t.lower().replace("t-shirt", "tshirt")) if w not in STOP}

def price_range(q):
    q = q.lower().replace(",", "").replace("$", "")
    if m := re.search(r"between (\d+) and (\d+)", q):
        return int(m[1]), int(m[2])
    m = re.search(r"(?:under|below) (\d+)", q)
    return 0, int(m[1]) if m else 10**9

def search(messages, k=5):
    """Keyword retrieval; follow-ups inherit the previous topic and budget."""
    for n in (1, 2, 3):
        text = " ".join(messages[-n:])
        q = words(text)
        budget = next((r for m in reversed(messages[-n:]) if (r := price_range(m)) != (0, 10**9)), (0, 10**9))
        scored = [(len(q & words(f"{p['name']} {p['category']} {p['description']}")), p["rating"], p)
                  for p in PRODUCTS if budget[0] <= p["price"] <= budget[1]]
        hits = [x for x in scored if x[0]]
        if hits:
            top = max(h[0] for h in hits)
            return [h[2] for h in sorted(hits, key=lambda h: (h[0] == top, h[1]), reverse=True)][:k]
    if re.search(r"rated|value|recommend|gift", messages[-1].lower()):
        return sorted([x[2] for x in scored], key=lambda p: -p["rating"])[:k]
    return []
