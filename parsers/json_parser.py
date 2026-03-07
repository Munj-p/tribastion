import json

def parse_json(filepath):
    with open(filepath) as f:
        data = json.load(f)

    return json.dumps(data, indent=2)
