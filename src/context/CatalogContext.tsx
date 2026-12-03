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

const CURATED_PRODUCT_IMAGES: Record<string, string> = {
  'sony-bravia-65-4k-smart-oled-tv': 'https://www.expert.nl/cdn/resize/1500/media/frontend/catalog/products/016/372639016/1260x1260/372639016-14395174.jpg',
  'samsung-43-crystal-uhd-smart-tv': 'https://comandato.vtexassets.com/arquivos/ids/238489/UN43U8000FPCZE-1.png?v=638992530757400000',
  'samsung-600l-digital-inverter-refrigerator': 'https://a-static.mlcdn.com.br/800x800/geladeira-samsung-rs60-side-by-side-com-all-around-cooling-e-spacemax-628l-inox-look/samsung/3867/14fc8491c1e06b8efc77ae58b302a08c.jpg',
  'panasonic-320l-triple-door-refrigerator': 'https://pstw.panasonic.com.tw/shop/Upload/Product/20231106134412GLY515Q5.jpg',
  'heavy-duty-18-standing-pedestal-fan': 'https://www-konga-com-res.cloudinary.com/media/catalog/product/I/O/119570_1759813713.jpg',
  'holmes-digital-oscillating-tower-fan': 'https://images.thdstatic.com/productImages/4d0b04fa-2d4b-42d2-952d-fb275a271fb8/svn/holmes-floor-fans-12077-64_1000.jpg',
  'kenwood-chrome-heavy-duty-blender': 'https://shopkenwood.co.za/cdn/shop/files/BLM45.240_Hero_1011x1024.jpg?v=1774616846',
  'vitamix-professional-series-750-blender': 'https://www.vitamix.com/us/en_us/products/media_1fd53f630a70e3a624e6814ce238edf2cc90e251.jpg',
  'fagor-8kg-front-load-washing-machine': 'https://dam.elcorteingles.es/producto/www-001004710397912-00.jpg',
  'panasonic-10kg-inverter-washer-dryer': 'https://www.100percent.co.nz/img/containers/products/05_jpgs_no_tree/Panasonic_NAV85FC1WAU_01.jpg/015e5cc0bb599aad398eea4b864e3cb2.jpg',
  'panasonic-1-5hp-split-inverter-ac': 'https://www.jamarahome.com/cdn/shop/files/PANASONICSPLITAC1.5HPINVERTERR410CS-US12ZKDWHITE3.jpg?v=1765877181&width=1080',
  'sanyo-2hp-heavy-duty-split-ac': 'https://static-data2.manualslib.com/product-images/3ad/148102/sanyo-18khs72-air-conditioner.jpg',
  'apc-1100va-automatic-voltage-stabilizer': 'https://arteus.pe/cdn/shop/products/estabilizador-de-energia-250w-500va-apc-lsw500-ind-regulador-de-voltaje-contra-altas-tensiones-electricas-apc-line-r-3-salidas-universales-230v-arteus-2_800x.png?v=1708735133',
  'panasonic-25l-digital-microwave-oven': 'https://media.kitchenwarehouse.com.au/kitchenwarehouse/image/upload/c_fill%2Cg_face%2Cw_1250/f_auto/t_PDP_2000x2000/Supplier%20Images%20/2000px/Panasonic-Solo-Microwave-Oven-25L-White_1_2000px.jpg?imagetype=pdp_full',
  'breville-1-7l-stainless-electric-kettle': 'https://s3-ap-southeast-2.amazonaws.com/wc-prod-pim/JPEG_1000x1000/BE425BSS_breville_stainless_steel_kettle_1_7l.jpg',
  'hamilton-beach-countertop-air-fryer-oven': 'https://media.shopmyexchange.com/is/image/aafes/3924070_0000%3A2000-full-web?fmt=jpg&hei=1134&wid=1134',
  'acoustic-pro-5-1-home-theater-system': 'https://osiriss.lv/image/cache/catalog/a_image/products/8/4/5/1/3/3/460b18eaa8be6d674918a8d81f173661/440x440-1000x1000.png',
  'belkin-surge-protector-dual-usb': 'https://i.ebayimg.com/images/g/QCYAAOSwggplu7WJ/s-l1200.jpg',
};

function withCuratedProductImage(product: Product): Product {
  const curatedImage = CURATED_PRODUCT_IMAGES[product.slug];
  return curatedImage ? { ...product, imageUrl: curatedImage } : product;
}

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
        const list = snap.docs.map((d) => withCuratedProductImage(d.data() as Product));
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

  const products = cloudProducts.length > 0 ? cloudProducts : STARTER_PRODUCTS.map(withCuratedProductImage);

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
