# Workflow Instruction: airtable_search_leads (Next.js Adapted)

This workflow queries the Airtable Leads table based on dashboard filters, sorts them by rating, and returns the records to the client dashboard.

## Inputs
The backend API route (e.g., `GET /api/leads`) accepts the following parameters from the dashboard page:
- `city` (string, optional): The city name to find in the lead's address.
- `service` (string, optional): The type of service/business.
- `min_rating` (float, optional): The minimum rating to filter by.
- `status` (string, optional): The lead status (e.g., "lead", "won").
- `count` (integer, optional): The maximum number of results to return.

## Execution Steps (Next.js Server Side)
1. **Load Environment:** Next.js automatically loads the Airtable credentials from `.env`:
   - `AIRTABLE_API_KEY`
   - `AIRTABLE_BASE_ID`
   - `AIRTABLE_TABLE_NAME`
2. **Build Formula:** Construct the Airtable `filterByFormula` parameter to combine the filters using `AND`:
   - Match city in address: `FIND('{city}', {address})`
   - Match service: `{service} = '{service}'`
   - Match minimum rating: `{rating} >= {min_rating}`
   - Match status: `{Status} = '{status}'`
3. **Set Sorting:** Construct the sorting parameters to sort by `rating` in descending order.
4. **Set Limit:** Include `maxRecords={count}` to limit the output if requested.
5. **Send Request:** Perform a `GET` fetch request to the Airtable endpoint:
   `GET https://api.airtable.com/v0/{baseId}/{tableName}?filterByFormula=...&sort[0][field]=rating&sort[0][direction]=desc`
   Include the authorization header: `Authorization: Bearer {AIRTABLE_API_KEY}`.
6. **Return Response:** Parse and return the records array in a JSON response to the client dashboard.

## Expected Output
A JSON response containing the array of lead records matching the filters, sorted by rating in descending order.
