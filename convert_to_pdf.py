import re
import markdown

with open("FINAL_REPORT.md", "r", encoding="utf-8") as f:
    text = f.read()

# Replace \newpage with page break div
text = text.replace(r"\newpage", '<div class="page-break"></div>')

# Convert markdown to html with tables, fenced code, toc
html_content = markdown.markdown(
    text,
    extensions=['tables', 'fenced_code', 'toc', 'nl2br']
)

full_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>SE3002 Final Project Report - IDURAR ERP/CRM</title>
<style>
  @page {{
    size: A4;
    margin: 20mm 15mm 20mm 15mm;
  }}

  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 10pt;
    line-height: 1.5;
    color: #24292e;
    margin: 0;
    padding: 0;
  }}

  .page-break {{
    page-break-after: always;
    break-after: page;
  }}

  h1 {{
    font-size: 18pt;
    border-bottom: 2px solid #eaecef;
    padding-bottom: 6px;
    margin-top: 24px;
    margin-bottom: 12px;
    color: #1a202c;
    page-break-after: avoid;
    break-after: avoid;
  }}

  h2 {{
    font-size: 14pt;
    border-bottom: 1px solid #eaecef;
    padding-bottom: 4px;
    margin-top: 18px;
    margin-bottom: 8px;
    color: #2d3748;
    page-break-after: avoid;
    break-after: avoid;
  }}

  h3 {{
    font-size: 11pt;
    margin-top: 14px;
    margin-bottom: 6px;
    color: #4a5568;
    page-break-after: avoid;
    break-after: avoid;
  }}

  p {{
    margin-top: 4px;
    margin-bottom: 8px;
  }}

  table {{
    border-collapse: collapse;
    width: 100%;
    margin-top: 8px;
    margin-bottom: 14px;
    font-size: 8.5pt;
    page-break-inside: auto;
  }}

  tr {{
    page-break-inside: avoid;
    page-break-after: auto;
  }}

  th, td {{
    border: 1px solid #cbd5e0;
    padding: 5px 8px;
    text-align: left;
    vertical-align: top;
  }}

  th {{
    background-color: #f7fafc;
    font-weight: 600;
    color: #2d3748;
  }}

  tbody tr:nth-child(even) {{
    background-color: #f8fafc;
  }}

  pre {{
    background-color: #f6f8fa;
    border-radius: 4px;
    border: 1px solid #e1e4e8;
    padding: 10px;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
    font-size: 8pt;
    line-height: 1.35;
    overflow-x: auto;
    page-break-inside: avoid;
    margin: 8px 0;
  }}

  code {{
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
    background-color: #f1f5f9;
    padding: 2px 4px;
    border-radius: 3px;
    font-size: 8.5pt;
    color: #0f172a;
  }}

  pre code {{
    background-color: transparent;
    padding: 0;
    font-size: 8pt;
    color: inherit;
  }}

  blockquote {{
    margin: 8px 0;
    padding: 6px 12px;
    color: #4a5568;
    background-color: #f7fafc;
    border-left: 4px solid #4299e1;
    font-style: italic;
  }}

  ul, ol {{
    margin-top: 4px;
    margin-bottom: 8px;
    padding-left: 20px;
  }}

  li {{
    margin-bottom: 3px;
  }}

  hr {{
    border: 0;
    height: 1px;
    background: #e2e8f0;
    margin: 16px 0;
  }}
</style>
</head>
<body>
{html_content}
</body>
</html>
"""

with open("FINAL_REPORT.html", "w", encoding="utf-8") as f:
    f.write(full_html)

print("Generated FINAL_REPORT.html successfully.")
