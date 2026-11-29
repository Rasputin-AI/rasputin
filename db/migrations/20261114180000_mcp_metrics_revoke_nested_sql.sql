-- Nested SQL (query_to_xml and friends) runs strings the parser never sees.
-- The reader role must not execute those, or set_config to retarget the
-- project GUC / RESET ROLE back to the app user.

-- migrate:up

DO $$
DECLARE
    fn record;
    app_role text := current_user;
BEGIN
    FOR fn IN
        SELECT p.oid::regprocedure AS sig, p.proname
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'pg_catalog'
            AND p.proname IN (
                'cursor_to_xml',
                'cursor_to_xmlschema',
                'database_to_xml',
                'database_to_xml_and_xmlschema',
                'database_to_xmlschema',
                'query_to_xml',
                'query_to_xml_and_xmlschema',
                'query_to_xmlschema',
                'schema_to_xml',
                'schema_to_xml_and_xmlschema',
                'schema_to_xmlschema',
                'set_config',
                'table_to_xml',
                'table_to_xml_and_xmlschema',
                'table_to_xmlschema'
            )
    LOOP
        EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC', fn.sig);
        EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM rasputin_mcp_reader', fn.sig);
        IF fn.proname = 'set_config' THEN
            EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO %I', fn.sig, app_role);
        END IF;
    END LOOP;
END
$$;

-- migrate:down

DO $$
DECLARE
    fn record;
BEGIN
    FOR fn IN
        SELECT p.oid::regprocedure AS sig
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'pg_catalog'
            AND p.proname IN (
                'cursor_to_xml',
                'cursor_to_xmlschema',
                'database_to_xml',
                'database_to_xml_and_xmlschema',
                'database_to_xmlschema',
                'query_to_xml',
                'query_to_xml_and_xmlschema',
                'query_to_xmlschema',
                'schema_to_xml',
                'schema_to_xml_and_xmlschema',
                'schema_to_xmlschema',
                'set_config',
                'table_to_xml',
                'table_to_xml_and_xmlschema',
                'table_to_xmlschema'
            )
    LOOP
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO PUBLIC', fn.sig);
    END LOOP;
END
$$;
