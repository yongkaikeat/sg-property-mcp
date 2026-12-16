# sg-property-mcp

Singapore property data for AI assistants and notebooks.

- **MCP server**: gives Claude, Cursor and other MCP clients 3 tools for Singapore home sales.
- **Sample data**: 500 HDB resale rows (2024–2026) with psf, coordinates, nearest MRT exit and primary school counts.
- **Starter notebook**: DuckDB queries on the sample, then a live API call.

The MCP server calls the [SG Property Pulse API](https://rapidapi.com/YongKaiKeat/api/sg-property-pulse1) on RapidAPI. The Basic plan is free (500 calls a month).

## Tools

| Tool | What it returns |
| :--- | :--- |
| `search_transactions` | HDB resale (2017 onwards) and private condo, apartment and EC sales (last 5 years). Filter by type, town, district, postal sector, month range and psf. |
| `comparable_sales` | Recent similar sales near a postal code for a floor area, with their median psf. New launches are left out by default. Set `include_new_sales` to count them. |
| `amenities` | Nearest MRT exits and primary schools within 1 km and 2 km of a postal code. School distances are straight lines from one point at the school, so check results near 1 km or 2 km in OneMap School Query. |

## Set up

1. Subscribe to the free Basic plan at https://rapidapi.com/YongKaiKeat/api/sg-property-pulse1 and copy your key.
2. Add the server to your MCP client. For Claude Desktop, edit `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "sg-property": {
      "command": "npx",
      "args": ["-y", "github:yongkaikeat/sg-property-mcp"],
      "env": { "RAPIDAPI_KEY": "<your key>" }
    }
  }
}
```

For Claude Code:

```bash
claude mcp add sg-property --env RAPIDAPI_KEY=<your key> -- npx -y github:yongkaikeat/sg-property-mcp
```

3. Ask, for example: "What did 4-room flats in Tampines sell for this year?" or "Is $650,000 fair for a 68 sqm flat at postal code 560314?"

Node.js 18 or later is required.

## Notebook

```bash
pip install duckdb requests jupyter
jupyter notebook notebook/starter.ipynb
```

## Develop

```bash
npm install
npm test
```

## Data licence

The code is under the MIT licence. The data is not.

`data/hdb_resale_sample.csv` contains information from Resale flat prices based on registration date from Jan-2017 onwards accessed on 2026-12-14 from Data.gov.sg which is made available under the terms of the Singapore Open Data Licence version 1.0 https://data.gov.sg/open-data-licence. The MRT and school columns contain information from LTA MRT Station Exit (GEOJSON) and General information of schools, accessed on 2026-12-14 from Data.gov.sg under the same licence.

Each API response lists the licence notice for every source it uses in `meta.attribution`.

This project is independent. HDB, URA, LTA, MOE and SLA do not endorse it.
