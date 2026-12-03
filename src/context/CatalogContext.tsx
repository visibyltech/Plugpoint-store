import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { STARTER_PRODUCTS } from '../data/seedCatalog';
import { Product } from '../types/store';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';
import { useAuth } from './AuthContext';

interface CatalogContextValue {
  products: Product[];
  loading: boolean;
  isCloudSynced: boolean;
  seedCatalogToFirestore: () => Promise<void>;
  getProductBySlugOrId: (slugOrId: string) => Product | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [seededAttempted, setSeededAttempted] = useState(false);

  const seedCatalogToFirestore = useCallback(async () => {
    try {
      const batch = writeBatch(db);
      for (const product of STARTER_PRODUCTS) {
        const ref = doc(db, 'products', product.id);
        batch.set(ref, {
          ...product,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Product);
        setCloudProducts(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'products');
      }
    );
    return () => unsub();
  }, []);

  // Automatically seed starter catalog to Firestore once an admin logs in and catalog is empty
  useEffect(() => {
    if (!loading && isAdmin && cloudProducts.length === 0 && !seededAttempted) {
      setSeededAttempted(true);
      void seedCatalogToFirestore();
    }
  }, [loading, isAdmin, cloudProducts.length, seededAttempted, seedCatalogToFirestore]);

  const products = cloudProducts.length > 0 ? cloudProducts : STARTER_PRODUCTS;

  const getProductBySlugOrId = useCallback(
    (slugOrId: string) =>
      products.find((p) => p.slug === slugOrId || p.id === slugOrId),
    [products]
  );

  return (
    <CatalogContext.Provider
      value={{
        products,
        loading,
        isCloudSynced: cloudProducts.length > 0,
        seedCatalogToFirestore,
        getProductBySlugOrId,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
