import pytesseract
from PIL import Image

def parse_image(filepath):

    img = Image.open(filepath)

    text = pytesseract.image_to_string(img)

    return text
