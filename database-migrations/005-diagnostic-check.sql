-- ============================================================================
-- DIAGNOSTIC CHECK - Run this to see what's happening
-- ============================================================================

-- 1. Check if linking_audit table exists and what columns it has
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'linking_audit'
ORDER BY ordinal_position;

-- 2. Check if the functions exist
SELECT 
    routine_name,
    routine_type,
    data_type as return_type
FROM information_schema.routines 
WHERE routine_name IN (
    'generate_linking_code',
    'revoke_linking_code', 
    'link_parent_student',
    'remove_parent_student_link'
)
ORDER BY routine_name;

-- 3. Try a simple test of remove_parent_student_link to see the actual error
-- (This will fail but show us the exact error message)
-- Comment this out if you want, it's just for testing
-- SELECT remove_parent_student_link(
--     '00000000-0000-0000-0000-000000000000'::uuid,
--     '00000000-0000-0000-0000-000000000000'::uuid
-- );
