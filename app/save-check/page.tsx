'use client';

import {InternalAccessGate} from '@/components/internal-access';
import {SaveAccessCheck} from '@/components/save-access-check';

export default function SaveCheckPage(){
  return <InternalAccessGate>{()=> <SaveAccessCheck/>}</InternalAccessGate>;
}
