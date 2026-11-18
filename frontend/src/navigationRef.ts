import { createNavigationContainerRef } from '@react-navigation/native';

export type RootTabParamList = {
  Home: undefined;
  Sites: undefined;
  Progress: undefined;
  Attendance: undefined;
  Materials: undefined;
  Sales: {section:'inventory'|'bookings'|'customers'; request:number} | undefined;
  Workers: undefined;
  Brokers: undefined;
  Reports: undefined;
  Docs: undefined;
};

export const navigationRef = createNavigationContainerRef<RootTabParamList>();

export function navigate(name: keyof RootTabParamList): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name);
  }
}
