from PIL import Image, ImageDraw, ImageFont

def write_image(text: str, output_filepath: str):
    # Create a blank white image large enough to hold the text
    # A generic size for a basic text dump
    img = Image.new('RGB', (800, 1000), color=(255, 255, 255))
    d = ImageDraw.Draw(img)
    
    # Try to use a default font
    # Truncate text if too long to avoid huge image requirements
    d.text((10,10), text[:5000], fill=(0,0,0))
    
    img.save(output_filepath)
