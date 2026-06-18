---
name: postgis-spatial-expert
description: Instructs the agent on writing highly optimized PostGIS queries for location discovery and GPS check-ins.
---

# PostGIS Spatial Expert Skill

When working with spatial data or PostgreSQL queries for MyMatching, follow these rules:

## Geospatial Queries
* **Proximity Searches:** Always use optimized PostGIS spatial indices (e.g., GiST) for calculating distances. Use `ST_DWithin` instead of `ST_Distance` in WHERE clauses to utilize the index effectively.
* **Data Types:** Store activity locations and user coordinates using the PostGIS `geometry(Point, 4326)` or `geography(Point, 4326)` types.

## GPS Check-Ins
* Validate attendance using precise GPS coordinates.
* Ensure spatial calculations account for minor GPS drift (e.g., use a reasonable radius like 50-100 meters for a successful check-in).
