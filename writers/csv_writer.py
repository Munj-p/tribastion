def write_csv(text: str, output_filepath: str):
    # CSVs converted to string by Pandas to_string() are hard to revert perfectly.
    # Therefore, we just write the text block directly into a CSV file.
    with open(output_filepath, "w") as f:
        f.write(text)
