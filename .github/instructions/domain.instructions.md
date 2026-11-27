---
applyTo: "**"
---

# Domain rules

- Sources and discoveries are separate domain entities.
- Discoveries and sources have a many-to-many relationship.
- Multiple observations and timestamps may exist between the same source and discovery.
- Personal notes and source-specific observations are independent.
- Removing an association must not delete either associated entity.
- Discoveries may exist without sources, images or geographical coordinates.
- Sources may exist without associated discoveries.
- Never fabricate missing information.
- Never automatically merge potential duplicate discoveries.
- An absence of discoveries does not imply that an area has been explored.