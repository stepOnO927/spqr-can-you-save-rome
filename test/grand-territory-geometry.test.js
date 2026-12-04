import test from 'node:test';

test('all grand-campaign operational cells are well formed',async()=>{
 await import('../tools/audit-grand-polygon-geometry.mjs');
});

test('different grand-campaign operational cells never claim the same land',async()=>{
 await import('../tools/audit-grand-polygon-overlap.mjs');
});

test('every ancient settlement marker is on the displayed land mask',async()=>{
 await import('../tools/audit-site-coast.mjs');
});

test('every operational cell within the modern land source follows its coastline',async()=>{
 process.env.SPQR_AUDIT_ALL_CELLS='1';
 try{await import('../tools/audit-catchment-coast.mjs')}
 finally{delete process.env.SPQR_AUDIT_ALL_CELLS}
});
