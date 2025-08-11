import React from 'react';
import { NavigationContainer, DefaultTheme, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import SearchScreen from '../screens/SearchScreen';
import MilestoneListScreen from '../screens/MilestoneListScreen';
import MapScreen from '../screens/MapScreen';
import RoutePreviewScreen from '../screens/RoutePreviewScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AppTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#ffffff',
  },
};

function Tabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Milestones" component={MilestoneListScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Route" component={RoutePreviewScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <NavigationContainer theme={AppTheme}>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={Tabs} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
} 