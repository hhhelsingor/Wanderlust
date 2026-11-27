--
-- PostgreSQL database dump
--

\restrict co7sNtLjFwwSa1j9RBMJwNIRSzfZx7Qu8V57K4ZPe78pZg2nbpDOiAYfn8SfEqC

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: inspiration_sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inspiration_sources (
    inspiration_id uuid NOT NULL,
    source_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: inspirations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inspirations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text,
    personal_note text,
    latitude double precision,
    longitude double precision,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    categories text[] DEFAULT '{}'::text[] NOT NULL,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT inspirations_categories_check CHECK (((cardinality(categories) <= 50) AND (array_position(categories, ''::text) IS NULL))),
    CONSTRAINT inspirations_coordinates_check CHECK ((((latitude IS NULL) AND (longitude IS NULL)) OR ((latitude IS NOT NULL) AND (longitude IS NOT NULL) AND ((latitude >= ('-90'::integer)::double precision) AND (latitude <= (90)::double precision)) AND ((longitude >= ('-180'::integer)::double precision) AND (longitude <= (180)::double precision))))),
    CONSTRAINT inspirations_tags_check CHECK (((cardinality(tags) <= 50) AND (array_position(tags, ''::text) IS NULL))),
    CONSTRAINT inspirations_title_check CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 200)))
);


--
-- Name: observation_timestamps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.observation_timestamps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    observation_id uuid NOT NULL,
    seconds integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT observation_timestamps_seconds_check CHECK ((seconds >= 0))
);


--
-- Name: observations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.observations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    inspiration_id uuid NOT NULL,
    source_id uuid NOT NULL,
    statement text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    version integer NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL,
    checksum text
);


--
-- Name: sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sources (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    url text,
    title text,
    source_type text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sources_not_empty CHECK (((url IS NOT NULL) OR (title IS NOT NULL) OR (source_type IS NOT NULL))),
    CONSTRAINT sources_title_length CHECK (((title IS NULL) OR (char_length(title) <= 200))),
    CONSTRAINT sources_type_length CHECK (((source_type IS NULL) OR (char_length(source_type) <= 80))),
    CONSTRAINT sources_url_length CHECK (((url IS NULL) OR (char_length(url) <= 2000)))
);


--
-- Data for Name: inspiration_sources; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inspiration_sources (inspiration_id, source_id, created_at) FROM stdin;
c7156bd2-ed30-41f5-8425-c755bfa62ca5	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 13:18:00.594456+00
745d9355-6726-4e5c-ab99-068bfa33c556	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 14:31:53.172524+00
745d9355-6726-4e5c-ab99-068bfa33c556	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 14:34:37.919613+00
6eb87c62-29aa-44aa-8c75-4b8a18e52721	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 14:37:37.176858+00
84733ede-c020-4255-ba66-e080d3293770	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 14:42:08.04816+00
0cc62d16-95ec-4d67-91ae-099b758f0d46	9c13347c-766f-408b-a2ae-51345811544a	2026-11-27 15:21:42.420384+00
0cc62d16-95ec-4d67-91ae-099b758f0d46	3505ad87-5640-4d4d-86e2-3ab1e15e55dd	2026-11-27 15:23:22.281912+00
bb234d61-795e-4dac-992f-8c5cee854570	bef8f127-f189-4161-b4e4-ad3a8a7ac6cb	2026-11-27 15:26:56.879361+00
13f4055f-6ff4-44d1-a39d-c47f33c7f94f	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:28:57.441985+00
3ad8a462-a267-4a05-8d80-95d89d25fe59	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:31:12.186977+00
0b495116-87c4-4cc3-9790-626f9b620e62	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:33:05.735688+00
65d69472-a8f1-4dbb-a74b-eefc20ee2d30	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:34:11.178059+00
d85189a4-f1b4-4b88-9459-21786224e838	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:36:25.485013+00
00859dc9-29fd-434c-84e3-bc24a063fcc0	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:38:28.892871+00
84733ede-c020-4255-ba66-e080d3293770	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:39:28.792056+00
5f4c6954-37d3-4b44-8009-094e0afdbbaf	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:40:43.299022+00
5ef4970b-a366-4cc3-81dd-24ebb78f4e0b	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:41:43.952617+00
c661da03-8619-42ec-ba4d-043398ae2e71	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:43:16.922394+00
6e9e410e-b317-4f93-82cc-17d8d20f7cb1	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:44:27.833053+00
ebe1afc2-9843-428f-b7f4-bf092208c7e1	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:45:49.087585+00
9650a2e5-01c1-4ca7-8493-56a6fe67f5de	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:48:18.464246+00
ad126eca-c618-4200-8c1c-08e75b061c04	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:50:18.750081+00
acd5fdb2-2b9e-4c1f-a9be-dc7e38686dde	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:52:16.535689+00
7f277845-a1d4-4775-80d9-49d7c07f5183	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:55:01.963164+00
b75c3e01-416a-47cb-a116-4a7748b7b5a3	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:56:28.796124+00
0bb2ff92-d410-4439-be47-2901a669fbab	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:57:26.240458+00
68ac8787-5086-4225-b5f4-f39834131591	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 15:58:55.17185+00
8f9f99f5-a45c-4b12-a3e9-0add34de8850	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 16:00:12.028356+00
c75fb000-f330-4363-803c-689590d806b1	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 16:01:32.230127+00
53de6927-9308-421a-8556-05ebfdc4d38b	5445e60f-2f5e-4145-99f1-f80d9dc5017a	2026-11-27 16:03:00.895168+00
13f4055f-6ff4-44d1-a39d-c47f33c7f94f	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:05:42.403551+00
7f277845-a1d4-4775-80d9-49d7c07f5183	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:09:49.225547+00
c007f142-d80b-4808-9a88-a840607af150	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:11:30.228532+00
730fe85f-b411-4a67-b022-a2961cda5fdd	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:13:23.289698+00
6eb87c62-29aa-44aa-8c75-4b8a18e52721	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:15:01.399372+00
5ef4970b-a366-4cc3-81dd-24ebb78f4e0b	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:16:43.967301+00
c75fb000-f330-4363-803c-689590d806b1	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:19:36.123866+00
00859dc9-29fd-434c-84e3-bc24a063fcc0	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:20:57.089989+00
6e9e410e-b317-4f93-82cc-17d8d20f7cb1	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:22:04.593376+00
9650a2e5-01c1-4ca7-8493-56a6fe67f5de	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:23:41.47626+00
e0c0da03-ebee-4ed0-868a-9d9c60273af8	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:25:42.188095+00
f76fd23a-2fc9-49e3-ada7-2ed36ba2eb5a	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	2026-11-27 16:28:04.295861+00
631642ef-83ab-4d5f-816c-cdbf66945510	68d7468c-12af-4d35-ba72-32fc0c679198	2026-11-27 16:31:07.672134+00
745d9355-6726-4e5c-ab99-068bfa33c556	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:32:34.185717+00
3105b13b-beb2-4e45-96ac-b63190f87eca	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:33:44.387176+00
ad126eca-c618-4200-8c1c-08e75b061c04	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:35:03.563138+00
bad9b4b3-3b00-4c50-a515-818ba8d19635	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:35:58.18695+00
9a7b6fe1-2f50-4e62-bb60-1d923f55f4b3	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:37:29.001606+00
a82f6bc6-4cf5-4d38-bf50-9d73b3f19af6	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:38:36.233007+00
6e9e410e-b317-4f93-82cc-17d8d20f7cb1	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:39:41.15526+00
00859dc9-29fd-434c-84e3-bc24a063fcc0	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	2026-11-27 16:40:07.430876+00
a82f6bc6-4cf5-4d38-bf50-9d73b3f19af6	966c306e-0961-445f-8fae-89a0244421fb	2026-11-27 16:41:47.468358+00
\.


--
-- Data for Name: inspirations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inspirations (id, title, description, personal_note, latitude, longitude, created_at, updated_at, categories, tags) FROM stdin;
745d9355-6726-4e5c-ab99-068bfa33c556	Gardens by the Bay	Botanical Garden in Singapore	\N	1.282375	103.864273	2026-11-27 14:12:28.51192+00	2026-11-27 14:34:52.14064+00	{Attraction}	{}
84733ede-c020-4255-ba66-e080d3293770	The Merlion	A statue in Singapore of the mythical merlion	Instagrammable	1.2867968220227275	103.85450163232454	2026-11-27 14:41:13.54411+00	2026-11-27 14:41:13.54411+00	{Attraction}	{Instagrammable}
8f9f99f5-a45c-4b12-a3e9-0add34de8850	National Stadium, Singapore	\N	Sports and concerts	1.3044634930488326	103.87473530905825	2026-11-27 15:59:50.327119+00	2026-11-27 16:00:31.166584+00	{}	{}
0cc62d16-95ec-4d67-91ae-099b758f0d46	Atlantis the Royal	Dubai Hotel	\N	25.13883409329138	55.1277063823144	2026-11-27 15:20:43.762015+00	2026-11-27 15:20:43.762015+00	{Hotels}	{}
ff942abf-fd62-4b31-816e-36161eb31939	Atlantis the Palm	Dubai Hotel	\N	25.1306655131468	55.11721358064237	2026-11-27 15:24:21.551849+00	2026-11-27 15:24:21.551849+00	{Hotels}	{}
bb234d61-795e-4dac-992f-8c5cee854570	Paramount Hotel	Dubai Hotel	\N	25.18663898045804	55.292011168822654	2026-11-27 15:26:16.492989+00	2026-11-27 15:26:16.492989+00	{Hotels}	{}
13f4055f-6ff4-44d1-a39d-c47f33c7f94f	Marina Bay Sands	Singapore Hotel	\N	1.2839934738319725	103.85912795487249	2026-11-27 15:28:51.635436+00	2026-11-27 15:28:51.635436+00	{Hotels}	{}
3ad8a462-a267-4a05-8d80-95d89d25fe59	Mount Faber Cable Car, Singapore	\N	\N	1.2713378702245224	103.81962065487203	2026-11-27 15:31:01.354947+00	2026-11-27 15:31:01.354947+00	{Attraction}	{}
0b495116-87c4-4cc3-9790-626f9b620e62	Singapore Oceanarium	\N	\N	1.258524197444752	103.82052312625488	2026-11-27 15:33:00.806634+00	2026-11-27 15:33:00.806634+00	{Attraction}	{}
65d69472-a8f1-4dbb-a74b-eefc20ee2d30	Universal Studios Singapore	\N	\N	1.2545320248831384	103.82381705601584	2026-11-27 15:34:04.234283+00	2026-11-27 15:34:04.234283+00	{Attraction}	{}
d85189a4-f1b4-4b88-9459-21786224e838	Resorts World Station, Singapore	Monorail	\N	1.2558620812973282	103.82089881259428	2026-11-27 15:36:17.39181+00	2026-11-27 15:36:17.39181+00	{Transport}	{}
00859dc9-29fd-434c-84e3-bc24a063fcc0	Chinatown, Singapore	\N	\N	1.2815368423177478	103.84465939568355	2026-11-27 15:38:21.991605+00	2026-11-27 15:38:21.991605+00	{Area}	{}
5f4c6954-37d3-4b44-8009-094e0afdbbaf	ArtScience Museum, Singapore	\N	\N	1.286509773602393	103.85927702625551	2026-11-27 15:40:36.018713+00	2026-11-27 15:40:36.018713+00	{Museum}	{}
5ef4970b-a366-4cc3-81dd-24ebb78f4e0b	Singapore Zoo	\N	\N	1.4045308340006475	103.79303372625462	2026-11-27 15:41:37.144401+00	2026-11-27 15:41:37.144401+00	{Museum}	{}
c661da03-8619-42ec-ba4d-043398ae2e71	River Wonders, Singapore	\N	\N	1.4039467762968425	103.79066246389387	2026-11-27 15:43:05.250526+00	2026-11-27 15:43:05.250526+00	{Attraction}	{}
6e9e410e-b317-4f93-82cc-17d8d20f7cb1	Kampong Glam, Singapore	Arab area of Singapore	\N	1.3015389793767866	103.86228743076911	2026-11-27 15:44:21.454803+00	2026-11-27 15:44:49.961925+00	{Area}	{}
c75fb000-f330-4363-803c-689590d806b1	East Coast Park, Singapore	\N	\N	1.3009879940279578	103.9122080550909	2026-11-27 16:01:28.393012+00	2026-11-27 16:01:28.393012+00	{Park}	{}
ebe1afc2-9843-428f-b7f4-bf092208c7e1	Boat Quay, Singapore	Restaurant area	Known for seafood restaurants	1.2861632168326638	103.85019888392706	2026-11-27 15:45:43.569719+00	2026-11-27 15:47:42.266262+00	{Area}	{}
53de6927-9308-421a-8556-05ebfdc4d38b	Water Park, Singapore	\N	\N	1.4033728134234904	103.91322089741934	2026-11-27 16:02:56.94122+00	2026-11-27 16:02:56.94122+00	{Park}	{}
9650a2e5-01c1-4ca7-8493-56a6fe67f5de	Clarke Quay, Singapore	\N	Shopping, restaurants and boat rides	1.2908061948573974	103.84636690905837	2026-11-27 15:48:13.330482+00	2026-11-27 15:49:38.463879+00	{}	{}
ad126eca-c618-4200-8c1c-08e75b061c04	CapitaSpring, Singapore	Building with floating gardens	\N	1.28461754431202	103.85021224345184	2026-11-27 15:50:15.609045+00	2026-11-27 15:51:15.13166+00	{Attraction}	{}
acd5fdb2-2b9e-4c1f-a9be-dc7e38686dde	Little India, Singapore	\N	\N	1.3065787109500502	103.85179263314376	2026-11-27 15:52:13.275658+00	2026-11-27 15:52:13.275658+00	{Area}	{}
7f277845-a1d4-4775-80d9-49d7c07f5183	Singapore Flyer	Ferris Wheel	"best around sunset"	1.2894704166066722	103.86310461091131	2026-11-27 15:54:42.561491+00	2026-11-27 15:55:47.237129+00	{Attraction}	{}
b75c3e01-416a-47cb-a116-4a7748b7b5a3	National Museum of Singapore	\N	\N	1.2970634943772246	103.8485949281081	2026-11-27 15:56:24.460847+00	2026-11-27 15:56:24.460847+00	{Museum}	{}
0bb2ff92-d410-4439-be47-2901a669fbab	Orchard Road, Singapore	\N	Shopping Area	1.3049813894851503	103.83217693974603	2026-11-27 15:57:22.49552+00	2026-11-27 15:57:57.978779+00	{Shopping}	{}
68ac8787-5086-4225-b5f4-f39834131591	National Gallery Singapore	Art Museum	\N	1.290404042658455	103.85152742625539	2026-11-27 15:58:45.427585+00	2026-11-27 15:59:19.017596+00	{Museum}	{}
c007f142-d80b-4808-9a88-a840607af150	The Esplanade, Singapore	Centre for Performing Arts	"The Durian"	1.2901362210287415	103.85651136858273	2026-11-27 16:11:18.075765+00	2026-11-27 16:12:21.197463+00	{Attraction}	{}
730fe85f-b411-4a67-b022-a2961cda5fdd	Singapore Botanic Gardens	\N	\N	1.3140863970121084	103.81589213974699	2026-11-27 16:13:17.569858+00	2026-11-27 16:13:17.569858+00	{Attraction}	{}
6eb87c62-29aa-44aa-8c75-4b8a18e52721	Sentosa Island	Island off Singapore, filled with attractions and beaches\n	\N	1.2494	103.8303	2026-11-27 14:37:27.216937+00	2026-11-27 16:15:40.315515+00	{Area}	{}
c7156bd2-ed30-41f5-8425-c755bfa62ca5	The Jewel Changi Airport	Indoor circular waterfall in the mall connected to Changi Airport in Singapore	\N	1.359167	103.989441	2026-11-27 12:34:24.593192+00	2026-11-27 13:19:04.025598+00	{Attraction}	{}
e0c0da03-ebee-4ed0-868a-9d9c60273af8	Haw Par Villa	"Travel through the 10 courts of hell"	Statue park	1.2827353478066026	103.78182439741971	2026-11-27 16:25:28.824388+00	2026-11-27 16:26:51.597165+00	{Attraction}	{}
f76fd23a-2fc9-49e3-ada7-2ed36ba2eb5a	Suntec City, Singapore	See the fountain of wealth	\N	1.2952098751922345	103.85832633630228	2026-11-27 16:27:51.75985+00	2026-11-27 16:28:38.824276+00	{Area}	{}
631642ef-83ab-4d5f-816c-cdbf66945510	Raffles, Singapore	\N	\N	1.2950820684138478	103.85450445509203	2026-11-27 16:30:35.405998+00	2026-11-27 16:30:35.405998+00	{Hotels}	{}
3105b13b-beb2-4e45-96ac-b63190f87eca	Marina Bay, Singapore	\N	\N	1.2867942521375473	103.85646747316174	2026-11-27 16:33:31.859047+00	2026-11-27 16:33:31.859047+00	{Area}	{}
bad9b4b3-3b00-4c50-a515-818ba8d19635	Fort Siloso Skywalk	\N	\N	1.258260866217758	103.81077676858301	2026-11-27 16:35:50.237716+00	2026-11-27 16:35:50.237716+00	{Attraction}	{}
9a7b6fe1-2f50-4e62-bb60-1d923f55f4b3	Faber Point	\N	\N	1.2737820224154452	103.81762368207498	2026-11-27 16:37:09.888802+00	2026-11-27 16:37:42.203681+00	{Viewpoint}	{}
a82f6bc6-4cf5-4d38-bf50-9d73b3f19af6	Changi Airport, Singapore	\N	\N	1.3595801514216643	103.989880297977	2026-11-27 16:38:30.097444+00	2026-11-27 16:38:30.097444+00	{Transport,Airport}	{}
\.


--
-- Data for Name: observation_timestamps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.observation_timestamps (id, observation_id, seconds, created_at) FROM stdin;
18fdb694-4ba8-49da-8b72-9261cd1cee94	fa888af6-c904-4e67-99e2-a25509abbee5	1125	2026-11-27 13:19:43.46762+00
0ed8f72b-1b07-468c-a0b8-e2e2e2e5a2ee	01e1f8c0-1b44-42e7-830b-bc0210560fcd	140	2026-11-27 14:32:21.623629+00
1998c1fd-477b-4eae-ab4a-b7c375b2750f	d523c59b-20ea-4584-89ad-5d21e3081639	70	2026-11-27 14:34:49.63836+00
5ba60edc-51e5-4855-9d1e-b2d3d2c45ee4	f38c544a-9cec-4e5a-8cda-3b729bf13a61	299	2026-11-27 14:44:03.597086+00
cf55829c-06e3-47f1-b379-5c762886329d	11409c75-b8d7-4464-be53-38c5102f595c	31	2026-11-27 15:29:12.279883+00
e97f82d2-7b9d-45ec-b743-c73443292152	2d73290f-0c31-4b8a-8db6-0369f67cdacd	223	2026-11-27 15:31:19.217029+00
968086a0-3bfd-4dbd-9a72-c6c755d716b5	200c31ed-51d2-4a49-8ec8-c34d7292b3b2	260	2026-11-27 15:32:15.892168+00
7f3c0f60-ead8-4fb2-a41d-d6fd2c3c164f	7eb235b1-0172-4262-85da-c1a6c30efdc9	285	2026-11-27 15:33:15.268351+00
57a8cf51-ba5f-487b-8522-5be7d711950d	cd95af4b-6586-4f6d-9f61-f2a774f5e105	335	2026-11-27 15:34:19.858039+00
faf9053f-66af-4216-b677-d44ca192d25c	4e4a16ae-436c-465d-9f70-d74234463bbf	396	2026-11-27 15:36:32.147726+00
a3e256fa-e2b1-473b-a604-730433676027	c8f9a6a2-4532-49f4-b455-03549c01a10c	557	2026-11-27 15:38:36.247904+00
31e97dcb-e48d-4a80-b67a-3fb090d67a2c	fb043739-063a-4c1c-90e9-1cfdbb4274a5	616	2026-11-27 15:39:38.748958+00
ca418fac-fcf0-434e-b360-104402c0e6ba	957641f9-7f6f-4a03-b1c2-69db3894f7b6	638	2026-11-27 15:40:51.881962+00
5596d6fe-57a8-4030-9cb0-14db53744e73	f987429a-daea-4704-989f-bc0e95e20163	703	2026-11-27 15:42:09.897809+00
4f20acd7-1861-47d3-8d5c-291323aaf84d	c39cd412-77b6-4da0-8b8c-e991cfc57945	770	2026-11-27 15:43:27.045836+00
17a0bcc6-b399-40be-a024-de240d6013b4	08e16262-37be-414c-b806-1523c282bbb8	874	2026-11-27 15:44:36.441397+00
b46766bf-b0c9-4aef-8718-660ec4122c2f	050ad9e6-5630-40f5-b49e-50270b4f8370	935	2026-11-27 15:46:13.102523+00
4f602472-fea6-4f1e-a630-23a62472fa14	89167e3c-09dc-4c1d-a638-e3abbaebedb0	1012	2026-11-27 15:48:53.676235+00
05f04c7b-d352-4abd-836c-a1bf0700807d	75be1493-ed39-4843-a0d5-38ab7cf9c882	1187	2026-11-27 15:52:30.079161+00
c79ca86e-5178-4145-8b7b-a6fd40a7147f	3494cee8-1476-4f5b-b518-20dc97f45872	1287	2026-11-27 15:55:14.488714+00
f03cef20-d9c3-40a8-83c5-926e9eaaa7e3	c837dfb2-cb1b-4f33-a39a-2744b4af8c43	1359	2026-11-27 15:56:43.515293+00
025f6727-5d9d-4ec7-8fbb-2d76d866dba6	fd7b409f-da26-4b24-adc8-22ea0d79c140	1417	2026-11-27 15:57:45.644137+00
849353c0-ea44-4c37-9361-0d384dd67b14	75fe5e19-d193-44a6-b520-12333df053d7	1505	2026-11-27 15:59:01.316647+00
1a465d10-907b-4bd5-9de6-0d522a627865	550d2a24-99f0-4605-b225-04917b66034b	1533	2026-11-27 16:00:18.369574+00
9d11bb13-ff1c-4a5d-9123-e1bf611d7a89	a236d422-6ebc-4e5a-87a8-f7c592dd1c74	1560	2026-11-27 16:01:41.573626+00
9e593784-6068-4870-baae-80c3509ecd16	2476c7f9-3c53-43b1-a9de-09f8af4471f1	1595	2026-11-27 16:03:09.464154+00
31244ea9-b13a-4d77-b3dc-20e79c9d50e5	99b69de4-d8b0-4a81-ae8a-0f5898730e20	90	2026-11-27 16:05:51.664931+00
aa30245b-7bde-4524-9b95-3fb2a9c96d60	29af6976-7f3d-4bee-84fc-960aa20b96c0	365	2026-11-27 16:09:54.820443+00
eabebe19-a9fb-4a88-a325-f6cace6b0906	b888738d-537f-47d2-b8a6-882d1577e8f6	418	2026-11-27 16:11:38.796774+00
da05d57f-442f-41ef-89e9-7605253aa892	dedf68ce-a882-4144-a215-249e99c390d2	466	2026-11-27 16:13:34.900532+00
c90e55ff-055a-4f98-82d5-0f5ff3eaa291	1acd13d3-27fe-4275-a877-1db9fccb8fc9	530	2026-11-27 16:15:08.162222+00
5de05ecd-9a99-4ce8-a5ba-904519be208f	c7f9b635-e6be-4b23-bab3-13f105d25ae6	603	2026-11-27 16:16:49.498501+00
ed11c9a5-3a8f-4fb1-af2f-28e0884c77bd	8eed26af-91ef-47bf-af33-74d0950a0fe9	713	2026-11-27 16:19:41.541431+00
3caaa202-3cb5-49d5-8fa5-23b17a9545f6	75642a84-08ce-43f2-b6f3-205c5af5e55f	770	2026-11-27 16:21:02.198741+00
936ad571-b735-40a8-8abf-c09bbc4cf537	8a88a972-7f45-402d-9dee-172d2c38ef9d	822	2026-11-27 16:22:11.8684+00
d9e92489-ff51-4bd5-a1a2-62b163f82797	97db1506-a48a-41a2-a14b-480bf8f0dab2	897	2026-11-27 16:23:51.564306+00
34587307-be8a-4a0f-9c1d-f0aa16544be8	bb891f92-b0fc-42ea-9bfe-077f0b94bbf8	965	2026-11-27 16:25:49.306781+00
001972cc-ef84-495e-b0e2-dc7517541346	4fad32df-c34d-4ab9-aa72-f53d80db4829	1010	2026-11-27 16:28:10.692781+00
0093098f-5d52-4093-b222-6116d80ce06c	caf307ec-1708-4e12-9fed-bab63c60d014	19	2026-11-27 16:32:40.410896+00
8fe3faf5-cf80-4b24-a6d1-a3e1cd8bf16b	14a82e3e-eecf-40b9-bc45-f9989fbeb020	110	2026-11-27 16:33:49.327336+00
23be2c8f-fdbd-41fa-8359-9062141e3b27	5e326e0f-0cbf-4c65-bb09-e4bb1820bbd4	187	2026-11-27 16:35:09.061834+00
18911b73-6ea7-49f3-86a6-40a87c6e661d	f7ddb6b9-42d5-4a92-affe-5b2c3d051dd2	327	2026-11-27 16:36:02.568409+00
b440cf50-1760-4ee0-b85d-652ca40b9e1f	63f457f7-a44a-48be-a30f-2badc415ddd5	428	2026-11-27 16:37:40.473003+00
1ec26f5a-93b9-4df6-8cb9-5358b8cb28b9	89acf8ff-23fb-49ce-89ec-c7c004127bdd	477	2026-11-27 16:38:51.130208+00
0d39b855-7510-4931-97ba-b0b3e9a4aa3b	1d0130a3-0500-435d-aa6f-ef614270ab26	588	2026-11-27 16:39:49.851908+00
4646a733-7d13-4866-99c0-1e3ebecb1764	5646a9b0-d084-4f4a-93f4-1040617069f9	644	2026-11-27 16:40:12.975309+00
\.


--
-- Data for Name: observations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.observations (id, inspiration_id, source_id, statement, created_at) FROM stdin;
fa888af6-c904-4e67-99e2-a25509abbee5	c7156bd2-ed30-41f5-8425-c755bfa62ca5	5445e60f-2f5e-4145-99f1-f80d9dc5017a	The Jewel	2026-11-27 13:19:43.46762+00
01e1f8c0-1b44-42e7-830b-bc0210560fcd	745d9355-6726-4e5c-ab99-068bfa33c556	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	Gardens by the Bay	2026-11-27 14:32:21.623629+00
d523c59b-20ea-4584-89ad-5d21e3081639	745d9355-6726-4e5c-ab99-068bfa33c556	5445e60f-2f5e-4145-99f1-f80d9dc5017a	Gardens by the Bay	2026-11-27 14:34:49.63836+00
f38c544a-9cec-4e5a-8cda-3b729bf13a61	84733ede-c020-4255-ba66-e080d3293770	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	The Merlion	2026-11-27 14:44:03.597086+00
11409c75-b8d7-4464-be53-38c5102f595c	13f4055f-6ff4-44d1-a39d-c47f33c7f94f	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:29:12.279883+00
2d73290f-0c31-4b8a-8db6-0369f67cdacd	3ad8a462-a267-4a05-8d80-95d89d25fe59	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:31:19.217029+00
200c31ed-51d2-4a49-8ec8-c34d7292b3b2	6eb87c62-29aa-44aa-8c75-4b8a18e52721	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:32:15.892168+00
7eb235b1-0172-4262-85da-c1a6c30efdc9	0b495116-87c4-4cc3-9790-626f9b620e62	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:33:15.268351+00
cd95af4b-6586-4f6d-9f61-f2a774f5e105	65d69472-a8f1-4dbb-a74b-eefc20ee2d30	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:34:19.858039+00
4e4a16ae-436c-465d-9f70-d74234463bbf	d85189a4-f1b4-4b88-9459-21786224e838	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:36:32.147726+00
c8f9a6a2-4532-49f4-b455-03549c01a10c	00859dc9-29fd-434c-84e3-bc24a063fcc0	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:38:36.247904+00
fb043739-063a-4c1c-90e9-1cfdbb4274a5	84733ede-c020-4255-ba66-e080d3293770	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:39:38.748958+00
957641f9-7f6f-4a03-b1c2-69db3894f7b6	5f4c6954-37d3-4b44-8009-094e0afdbbaf	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:40:51.881962+00
f987429a-daea-4704-989f-bc0e95e20163	5ef4970b-a366-4cc3-81dd-24ebb78f4e0b	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:42:09.897809+00
c39cd412-77b6-4da0-8b8c-e991cfc57945	c661da03-8619-42ec-ba4d-043398ae2e71	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:43:27.045836+00
08e16262-37be-414c-b806-1523c282bbb8	6e9e410e-b317-4f93-82cc-17d8d20f7cb1	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:44:36.441397+00
050ad9e6-5630-40f5-b49e-50270b4f8370	ebe1afc2-9843-428f-b7f4-bf092208c7e1	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:46:13.102523+00
89167e3c-09dc-4c1d-a638-e3abbaebedb0	9650a2e5-01c1-4ca7-8493-56a6fe67f5de	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:48:53.676235+00
75be1493-ed39-4843-a0d5-38ab7cf9c882	acd5fdb2-2b9e-4c1f-a9be-dc7e38686dde	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:52:30.079161+00
3494cee8-1476-4f5b-b518-20dc97f45872	7f277845-a1d4-4775-80d9-49d7c07f5183	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:55:14.488714+00
c837dfb2-cb1b-4f33-a39a-2744b4af8c43	b75c3e01-416a-47cb-a116-4a7748b7b5a3	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:56:43.515293+00
fd7b409f-da26-4b24-adc8-22ea0d79c140	0bb2ff92-d410-4439-be47-2901a669fbab	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:57:45.644137+00
75fe5e19-d193-44a6-b520-12333df053d7	68ac8787-5086-4225-b5f4-f39834131591	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 15:59:01.316647+00
550d2a24-99f0-4605-b225-04917b66034b	8f9f99f5-a45c-4b12-a3e9-0add34de8850	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 16:00:18.369574+00
a236d422-6ebc-4e5a-87a8-f7c592dd1c74	c75fb000-f330-4363-803c-689590d806b1	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 16:01:41.573626+00
2476c7f9-3c53-43b1-a9de-09f8af4471f1	53de6927-9308-421a-8556-05ebfdc4d38b	5445e60f-2f5e-4145-99f1-f80d9dc5017a	\N	2026-11-27 16:03:09.464154+00
99b69de4-d8b0-4a81-ae8a-0f5898730e20	13f4055f-6ff4-44d1-a39d-c47f33c7f94f	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:05:51.664931+00
29af6976-7f3d-4bee-84fc-960aa20b96c0	7f277845-a1d4-4775-80d9-49d7c07f5183	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:09:54.820443+00
b888738d-537f-47d2-b8a6-882d1577e8f6	c007f142-d80b-4808-9a88-a840607af150	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:11:38.796774+00
dedf68ce-a882-4144-a215-249e99c390d2	730fe85f-b411-4a67-b022-a2961cda5fdd	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:13:34.900532+00
1acd13d3-27fe-4275-a877-1db9fccb8fc9	6eb87c62-29aa-44aa-8c75-4b8a18e52721	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:15:08.162222+00
c7f9b635-e6be-4b23-bab3-13f105d25ae6	5ef4970b-a366-4cc3-81dd-24ebb78f4e0b	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:16:49.498501+00
8eed26af-91ef-47bf-af33-74d0950a0fe9	c75fb000-f330-4363-803c-689590d806b1	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:19:41.541431+00
75642a84-08ce-43f2-b6f3-205c5af5e55f	00859dc9-29fd-434c-84e3-bc24a063fcc0	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:21:02.198741+00
8a88a972-7f45-402d-9dee-172d2c38ef9d	6e9e410e-b317-4f93-82cc-17d8d20f7cb1	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:22:11.8684+00
97db1506-a48a-41a2-a14b-480bf8f0dab2	9650a2e5-01c1-4ca7-8493-56a6fe67f5de	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:23:51.564306+00
bb891f92-b0fc-42ea-9bfe-077f0b94bbf8	e0c0da03-ebee-4ed0-868a-9d9c60273af8	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:25:49.306781+00
4fad32df-c34d-4ab9-aa72-f53d80db4829	f76fd23a-2fc9-49e3-ada7-2ed36ba2eb5a	843f6739-ff4c-4bca-9e5e-b68aa791b0d6	\N	2026-11-27 16:28:10.692781+00
caf307ec-1708-4e12-9fed-bab63c60d014	745d9355-6726-4e5c-ab99-068bfa33c556	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:32:40.410896+00
14a82e3e-eecf-40b9-bc45-f9989fbeb020	3105b13b-beb2-4e45-96ac-b63190f87eca	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:33:49.327336+00
5e326e0f-0cbf-4c65-bb09-e4bb1820bbd4	ad126eca-c618-4200-8c1c-08e75b061c04	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:35:09.061834+00
f7ddb6b9-42d5-4a92-affe-5b2c3d051dd2	bad9b4b3-3b00-4c50-a515-818ba8d19635	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:36:02.568409+00
63f457f7-a44a-48be-a30f-2badc415ddd5	9a7b6fe1-2f50-4e62-bb60-1d923f55f4b3	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:37:40.473003+00
89acf8ff-23fb-49ce-89ec-c7c004127bdd	a82f6bc6-4cf5-4d38-bf50-9d73b3f19af6	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:38:51.130208+00
1d0130a3-0500-435d-aa6f-ef614270ab26	6e9e410e-b317-4f93-82cc-17d8d20f7cb1	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:39:49.851908+00
5646a9b0-d084-4f4a-93f4-1040617069f9	00859dc9-29fd-434c-84e3-bc24a063fcc0	dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	\N	2026-11-27 16:40:12.975309+00
\.


--
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.schema_migrations (version, applied_at, checksum) FROM stdin;
2	2026-11-27 09:07:25.180434+00	67e41b86ffab7aa2d54f1b00e53779d1a13a93b9795fddf6f76f524ed0ab4b3a
3	2026-11-27 09:07:25.180434+00	2706740bc40112f92fc91e1b7b44ffdc07eba6e95df5f7ff9a9862b11729e5e5
4	2026-11-27 09:07:25.180434+00	ab5c0b8f3fdcffb3ffcca3560324540b436d130aa7526d1cead30d1911c1dfaf
5	2026-11-27 09:07:25.180434+00	db4b61076a021bd5cdda5f8b21a9ec003472445a2e93c9d4d2d6c435f9e59d4e
1	2026-11-27 09:07:25.180434+00	a05afbbf72d005260cdb9458d9b6045f4e624738b527c0f2009268a373b6b13b
6	2026-11-27 14:58:07.096474+00	5d2130a7bbbda58fe67ff4c6c5a572ce0070fa00831470b6c79d7fd99240100a
\.


--
-- Data for Name: sources; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sources (id, url, title, source_type, created_at, updated_at) FROM stdin;
5445e60f-2f5e-4145-99f1-f80d9dc5017a	https://www.youtube.com/watch?v=hm5EwcGzJ9I	Best things to do in Singapore 2027 - Island Hopper TV	YouTube	2026-11-27 13:17:49.758893+00	2026-11-27 13:19:17.311188+00
843f6739-ff4c-4bca-9e5e-b68aa791b0d6	https://www.youtube.com/watch?v=q6WfR8H956s	Wonders of Singapore, More Travel Please	YouTube	2026-11-27 14:10:49.631124+00	2026-11-27 14:10:49.631124+00
9c13347c-766f-408b-a2ae-51345811544a	https://www.youtube.com/watch?v=cOun1gnEhec	Atlantis the Royal - Walk with me Tim	YouTube	2026-11-27 15:21:36.516515+00	2026-11-27 15:21:36.516515+00
3505ad87-5640-4d4d-86e2-3ab1e15e55dd	https://www.youtube.com/watch?v=_FdYMDL0t9Q	Atlantis the Royal - Nonstop Dan	YouTube	2026-11-27 15:23:10.71663+00	2026-11-27 15:23:10.71663+00
9fb5e9f4-61fc-4e53-b044-3e00ff09e162	https://www.youtube.com/watch?v=jGcRMXtsCw4	Atlantis, the Palm - ST Travel	YouTube	2026-11-27 15:24:58.943665+00	2026-11-27 15:24:58.943665+00
bef8f127-f189-4161-b4e4-ad3a8a7ac6cb	https://www.youtube.com/watch?v=N2eZSNOnhTk	Paramount Hotel Midtown - Lacuesta	YouTube	2026-11-27 15:26:43.863023+00	2026-11-27 15:26:43.863023+00
68d7468c-12af-4d35-ba72-32fc0c679198	https://www.youtube.com/watch?v=rbk_SGt5Iu4	Raffles - Walk with me Tim	YouTube	2026-11-27 16:30:59.230051+00	2026-11-27 16:30:59.230051+00
dd4679c0-8a21-487e-b5a6-1451fdfbd8f7	https://www.youtube.com/watch?v=e7ggc2LpVv8	Top 8 FREE things to do in Singapore - DashingHeights	YouTube	2026-11-27 16:32:09.225302+00	2026-11-27 16:32:09.225302+00
966c306e-0961-445f-8fae-89a0244421fb	https://www.youtube.com/watch?v=BHAGBmkiQnw&	Safiya Nygaard, I spent 24 hours at the Singapore Airport	YouTube	2026-11-27 16:41:32.614088+00	2026-11-27 16:41:32.614088+00
\.


--
-- Name: inspiration_sources inspiration_sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspiration_sources
    ADD CONSTRAINT inspiration_sources_pkey PRIMARY KEY (inspiration_id, source_id);


--
-- Name: inspirations inspirations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspirations
    ADD CONSTRAINT inspirations_pkey PRIMARY KEY (id);


--
-- Name: observation_timestamps observation_timestamps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.observation_timestamps
    ADD CONSTRAINT observation_timestamps_pkey PRIMARY KEY (id);


--
-- Name: observations observations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.observations
    ADD CONSTRAINT observations_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: sources sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources
    ADD CONSTRAINT sources_pkey PRIMARY KEY (id);


--
-- Name: inspiration_sources_source_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inspiration_sources_source_id_idx ON public.inspiration_sources USING btree (source_id);


--
-- Name: observation_timestamps_observation_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX observation_timestamps_observation_idx ON public.observation_timestamps USING btree (observation_id, seconds);


--
-- Name: observations_association_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX observations_association_idx ON public.observations USING btree (inspiration_id, source_id, created_at);


--
-- Name: inspiration_sources inspiration_sources_inspiration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspiration_sources
    ADD CONSTRAINT inspiration_sources_inspiration_id_fkey FOREIGN KEY (inspiration_id) REFERENCES public.inspirations(id) ON DELETE CASCADE;


--
-- Name: inspiration_sources inspiration_sources_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inspiration_sources
    ADD CONSTRAINT inspiration_sources_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id) ON DELETE CASCADE;


--
-- Name: observation_timestamps observation_timestamps_observation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.observation_timestamps
    ADD CONSTRAINT observation_timestamps_observation_id_fkey FOREIGN KEY (observation_id) REFERENCES public.observations(id) ON DELETE CASCADE;


--
-- Name: observations observations_association_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.observations
    ADD CONSTRAINT observations_association_fk FOREIGN KEY (inspiration_id, source_id) REFERENCES public.inspiration_sources(inspiration_id, source_id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict co7sNtLjFwwSa1j9RBMJwNIRSzfZx7Qu8V57K4ZPe78pZg2nbpDOiAYfn8SfEqC

