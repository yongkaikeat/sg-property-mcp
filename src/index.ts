#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const HOST = "sg-property-pulse1.p.rapidapi.com";
const KEY = process.env.RAPIDAPI_KEY;

const propertyType = z.enum(["hdb", "condo", "apartment", "ec"]);
const postalCode = z.string().regex(/^\d{6}$/).describe("6-digit Singapore postal code, for example 560314");
const month = z.string().regex(/^\d{4}-\d{2}$/).describe("YYYY-MM");

async function call(path: string, args: Record<string, unknown>) {
  if (!KEY) {
    return {
      isError: true,
      content: [{ type: "text" as const, text: "Set RAPIDAPI_KEY. Get a free key at https://rapidapi.com/YongKaiKeat/api/sg-property-pulse1" }],
    };
  }
  const url = new URL(path, `https://${HOST}`);
  for (const [k, v] of Object.entries(args)) if (v !== undefined) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { "x-rapidapi-host": HOST, "x-rapidapi-key": KEY } });
  const text = await res.text();
  return { isError: !res.ok, content: [{ type: "text" as const, text: res.ok ? text : `HTTP ${res.status}: ${text}` }] };
}

const server = new McpServer({ name: "sg-property-pulse", version: "0.1.0" });

server.registerTool(
  "search_transactions",
  {
    description:
      "Search Singapore home sales: HDB resale (2017 onwards) and private condo, apartment and EC sales (last 5 years). " +
      "Each row has price, psf, floor area, coordinates, nearest MRT exit and primary school counts. Dates are months.",
    inputSchema: {
      property_type: propertyType.optional(),
      town: z.string().optional().describe("HDB town, for example TAMPINES"),
      district: z.string().regex(/^\d{2}$/).optional().describe("URA postal district 01-28 (private only)"),
      postal_sector: z.string().regex(/^\d{2}$/).optional().describe("First 2 postal digits (HDB only)"),
      date_from: month.optional(),
      date_to: month.optional(),
      min_psf: z.number().positive().optional(),
      max_psf: z.number().positive().optional(),
      limit: z.number().int().min(1).max(100).optional().describe("Default 20"),
      offset: z.number().int().min(0).max(10000).optional(),
    },
  },
  (args) => call("/v1/transactions/search", args),
);

server.registerTool(
  "comparable_sales",
  {
    description:
      "Comparable sales near a Singapore postal code for a given floor area: recent similar sales and their median psf. " +
      "Use it to estimate a fair price for a home. New launches sold by developers are left out by default, because their prices raise the median.",
    inputSchema: {
      postal_code: postalCode,
      floor_area_sqm: z.number().positive().max(2000),
      property_type: propertyType.optional().describe("Default: the type sold at this postal code"),
      months: z.number().int().min(1).max(60).optional().describe("Look-back window, default 12"),
      include_new_sales: z.boolean().optional().describe("true also counts new launches sold by developers. Default false"),
    },
  },
  (args) => call("/v1/valuation/comparable", args),
);

server.registerTool(
  "amenities",
  {
    description:
      "Nearest MRT exits and primary schools within 1 km and 2 km of a Singapore postal code, with distances in metres. " +
      "School distances are straight lines from one point at the school. MOE measures from the school's land boundary, " +
      "so tell the user to check results near 1 km or 2 km in OneMap School Query. " +
      "phase_2c_two_track_from_2027 is true for schools that give no 1 km priority in Phase 2C from the 2027 P1 exercise.",
    inputSchema: { postal_code: postalCode },
  },
  (args) => call("/v1/enrichment/amenities", args),
);

await server.connect(new StdioServerTransport());
