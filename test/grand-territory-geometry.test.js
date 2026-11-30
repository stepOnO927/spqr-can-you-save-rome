import test from 'node:test';

test('all grand-campaign operational cells are well formed',async()=>{
 await import('../tools/audit-grand-polygon-geometry.mjs');
});

test('different grand-campaign operational cells never claim the same land',async()=>{
 await import('../tools/audit-grand-polygon-overlap.mjs');
});
