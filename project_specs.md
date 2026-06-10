# Project Specification: Lead Tracking Analytics Dashboard

## Objective

Build a simple, clean, and modern analytics dashboard for lead tracking that retrieves data from Airtable and displays key performance metrics, charts, and interactive filtering.

## Users

- Sales managers, marketing analysts, and operations teams who need to track leads, revenue performance, and conversion rates across different dimensions.

## Core Features

1. **Airtable Integration**: Retrieve dynamic lead and contract data from Airtable via API routes in Next.js.
2. **Key Metrics Display**:
   - Total Leads
   - Total Revenue
   - Contracts Won
   - Contract Won Conv Rate (%)
3. **Data Visualizations (Bar Charts)**:
   - Revenue by city
   - Closing rate by city
   - Revenue by service
   - Closing rate by service
4. **Interactive Filters**:
   - Filter by Rating range
   - Filter by Date range (via a date picker interface)
   - Filter by Services

## User Stories

- As a manager, I want to view top-level KPIs (Total Leads, Total Revenue, Contracts Won, Conversion Rate) at a glance so that I can quickly assess the current state of sales.
- As an analyst, I want to view bar charts breaking down revenue and closing rates by city and service so that I can identify the most profitable locations and services.
- As a user, I want to filter the dashboard by date range, rating, and service type so that I can drill down into specific sub-segments of lead data.

## Technical Requirements

- **Framework**: Next.js (React-based, using API routes to fetch Airtable data)
- **Database / API Source**: Airtable (acting as the database/data store)
- **APIs**: Airtable Web API (fetching records containing fields such as Name, service, address, website, rating, date_created, Status, revenue)
- **Authentication**: API Token/Key authentication for Airtable (stored in environment variables)
- **Deployment target**: Fully deployable to **Vercel**

## Constraints

- **Security**: Never expose API keys to the frontend. All calls to Airtable must go through Next.js backend API routes.
- **Environment Variables**: Use `AIRTABLE_API_KEY` and `AIRTABLE_BASE_ID` for configuration.
- **UI Design**: The UI must be highly polished, beautiful, modern, and responsive.

## Definition of Done

A feature is complete only when:
- Requirement works
- UI works
- Errors handled
- Tests pass
- Documentation updated
