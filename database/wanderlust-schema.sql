--
-- PostgreSQL database dump
--

\restrict 0X0gjaeDwE5IaXQmjoQOPVPOOhWMObNO6SirFTvvAkVPrYMJVFQDiMOuPn2CbxN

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

\unrestrict 0X0gjaeDwE5IaXQmjoQOPVPOOhWMObNO6SirFTvvAkVPrYMJVFQDiMOuPn2CbxN

