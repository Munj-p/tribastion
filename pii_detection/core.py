import re
from typing import Dict, List, Any
from presidio_analyzer import AnalyzerEngine, PatternRecognizer, Pattern
from presidio_anonymizer import AnonymizerEngine

# Initialize engines
analyzer = AnalyzerEngine(supported_languages=["en"])
anonymizer = AnonymizerEngine()

# Custom recognizer for Aadhaar (Indian National ID)
# Format: 12 digits, often with spaces (e.g., 1234 5678 9012)
aadhaar_pattern = Pattern(
    name="aadhaar_pattern",
    regex=r"\b\d{4}\s?\d{4}\s?\d{4}\b",
    score=0.8
)
aadhaar_recognizer = PatternRecognizer(
    supported_entity="AADHAAR",
    patterns=[aadhaar_pattern]
)
analyzer.registry.add_recognizer(aadhaar_recognizer)

# Custom recognizer for PAN (Indian Tax ID)
# Format: 5 Letters, 4 Digits, 1 Letter (e.g., ABCDE1234F)
pan_pattern = Pattern(
    name="pan_pattern",
    regex=r"\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b",
    score=0.8
)
pan_recognizer = PatternRecognizer(
    supported_entity="PAN",
    patterns=[pan_pattern]
)
analyzer.registry.add_recognizer(pan_recognizer)

def detect_and_redact_pii(text: str) -> Dict[str, Any]:
    """
    Analyzes the text for PII, redacts it, and returns the structured results.
    """
    if not text:
        return {"pii_detected": [], "redacted_text": ""}

    # Entities to look for
    entities = [
        "EMAIL_ADDRESS", "PHONE_NUMBER", "PERSON", 
        "LOCATION", "ORGANIZATION", "CREDIT_CARD",
        "IP_ADDRESS", "AADHAAR", "PAN"
    ]
    
    # Analyze
    results = analyzer.analyze(text=text, entities=entities, language="en")
    
    # Anonymize (redact)
    anonymized_result = anonymizer.anonymize(text=text, analyzer_results=results)
    
    # Format detected PII logic
    detected_list = []
    seen_values = set()
    
    # Priority sort to custom recognizers: AADHAAR and PAN
    # Let's sort results so that AADHAAR and PAN come first, overriding generic ones
    sorted_results = sorted(results, key=lambda x: 0 if x.entity_type in ["AADHAAR", "PAN"] else 1)
    
    for res in sorted_results:
        value = text[res.start:res.end]
        if value not in seen_values:
            detected_list.append({
                "type": res.entity_type,
                "value": value
            })
            seen_values.add(value)
        
    # Group logic to match desired format or uniquely store them
    # For now, just keeping a flat structure
    
    return {
        "pii_detected": detected_list,
        "redacted_text": anonymized_result.text
    }
