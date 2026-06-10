# Workflow Instruction: airtable_save_leads (Next.js Adapted)

This workflow describes saving scraped lead records into the specified Airtable base via Next.js API Routes.

## Inputs
- Receives a JSON payload (an array of lead objects) in the request body of a Next.js API Route (e.g., `POST /api/leads`).
- The lead objects should contain:
  - `name`
  - `service`
  - `address`
  - `website` (optional)
  - `rating` (optional)
  - `date_created` (ISO date string)
  - `status` (default: `"lead"`)
  - `revenue` (numeric value representing associated revenue, if applicable)

## Execution Steps (Next.js Server Side)
1. **Load Environment:** Next.js automatically loads the Airtable credentials from `.env`:
   - `AIRTABLE_API_KEY`
   - `AIRTABLE_BASE_ID`
   - `AIRTABLE_TABLE_NAME`
2. **Retrieve Request Payload:** Parse the incoming JSON request body containing the array of leads.
3. **Map Fields:** For each lead, map the fields to the Airtable table columns exactly:
   - `name` ➔ `Name`
   - `service` ➔ `service`
   - `address` ➔ `address`
   - `website` ➔ `website`
   - `rating` ➔ `rating` (numeric)
   - `date_created` ➔ `date_created` (date/string)
   - `status` ➔ `Status`
   - `revenue` ➔ `revenue` (numeric)
4. **Chunk Requests:** Since Airtable's record creation API allows a maximum of 10 records per request, split the leads array into batches of up to 10.
5. **Upload to Airtable:** Perform an asynchronous HTTP `POST` request using `fetch` or the Airtable JS SDK for each batch:
   `POST https://api.airtable.com/v0/{baseId}/{tableName}`
   Include the authorization header: `Authorization: Bearer {AIRTABLE_API_KEY}`.
6. **Return Response:** Send a successful `200 OK` JSON response containing the number of saved records.

## Expected Output
A JSON response containing the success status and the total count of successfully saved leads.
