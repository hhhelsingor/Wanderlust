# Project Wanderlust

## Vision

Wanderlust is a personal travel inspiration application.

Its purpose is to collect, organize and explore places,
experiences and destinations that I discover through videos,
articles, websites and other online sources, and that I might
want to experience myself someday.

It is not initially a travel planning or booking application.
It is a personal Dream Vacations Database.

## Inspirations

An inspiration represents something I have discovered that
I might want to experience.

Examples include:

- A restaurant featured in a YouTube video.
- A beautiful village mentioned in a travel blog.
- A scenic road discovered in a documentary.
- A hotel featured on a website.
- A historical landmark.
- A particular experience at a destination.

An inspiration may contain:

- A title and description.
- A geographical location.
- One or more source references.
- Observations from the source material.
- My own personal notes.
- Relevant categories and tags.

It must be possible to save incomplete inspirations and
enrich them later as more information becomes available.

## Sources

Inspirations originate from source material, such as:

- YouTube videos.
- Travel blogs.
- Online articles.
- Websites.
- Other online material.

Preserve references to the original sources, including
URLs and, where applicable, video timestamps.

A single source may contain multiple inspirations.

An inspiration may be supported by multiple sources.

Maintain a clear distinction between what I observed in
the source material and my own thoughts about it.

I should be able to return to the original source and
understand why I saved a particular inspiration.

## Geographical exploration

The primary interface must be a genuinely interactive,
three-dimensional representation of the Earth.

I want to rotate the globe freely, zoom from a global
perspective into individual destinations, and explore
my collected inspirations geographically.

Inspirations with known geographical locations should
appear at their corresponding positions on the globe.

Selecting an inspiration should provide access to its
details, sources, observations and personal notes.

The globe must remain usable when multiple inspirations
are located close to one another.

Inspirations without a known geographical location must
remain accessible and editable.

The globe is the central navigation experience, not a
decorative visualization or an optional alternative to
a conventional flat map.

## Managing inspirations

I should be able to:

- Create, edit and remove inspirations.
- Associate inspirations with geographical locations.
- Associate multiple sources with an inspiration.
- Record source observations and personal notes separately.
- Categorize and tag inspirations.
- Search, browse and filter my collection.
- Explore inspirations through the globe.

## Technical foundation

The application should use:

- A Python backend.
- A PostgreSQL database.
- A separate frontend.
- Docker Compose for local deployment.

The application should be local-first and deterministic.

It must not depend on artificial intelligence, language
models, agents or MCP servers for its runtime functionality.

AI-assisted development tools may be used during
implementation, but must not become application dependencies.

## Scope

Build a functional, visually appealing first version of
Wanderlust with a solid foundation for future development.

This is a new greenfield implementation.

Do not reuse application code from previous implementations.