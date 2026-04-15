import { Stack } from 'expo-router'
import React from 'react'

const Layout = () => {
  return (
    <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="[id]" options={{ headerShown: false }} />
        <Stack.Screen name="coverage/[coverageId]" options={{ headerShown: false }} />
        <Stack.Screen name="receipts/[receiptNumber]" options={{ headerShown: false }} />
    </Stack>
  )
}

export default Layout
