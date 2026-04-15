import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGetSharedProfile, useUpdateSharedProfile } from '@/services/api-hooks';
import { useSession } from '@/contexts/session-context';
import { useThemedColors } from '@/hooks/useThemedColors';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { uploadLocalImage } from '@/components/item/register/storage';
import type { Img } from '@/components/item/register/types';
import { useUser } from '@clerk/expo';

const PHONE_PATTERN = /^[0-9+()\-\s]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function splitDisplayName(displayName: string) {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return { firstName: '', lastName: '' };
  }

  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

const ProfileView = () => {
  const { colors } = useThemedColors();
  const { user } = useSession();
  const { user: clerkUser } = useUser();
  const { data: sharedProfileResponse, isLoading } = useGetSharedProfile();
  const { mutateAsync: updateSharedProfile, isPending: isSaving } = useUpdateSharedProfile();

  const [displayName, setDisplayName] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [nin, setNin] = useState<string>('');
  const [nextOfKinName, setNextOfKinName] = useState<string>('');
  const [nextOfKinEmail, setNextOfKinEmail] = useState<string>('');
  const [nextOfKinPhone, setNextOfKinPhone] = useState<string>('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);

  useEffect(() => {
    const sharedProfile = sharedProfileResponse?.data?.profile;
    const metadata = user?.user_metadata as any;
    const fullName =
      metadata?.display_name ||
      metadata?.full_name ||
      clerkUser?.fullName ||
      user?.email?.split('@')[0] ||
      '';

    setDisplayName(fullName);
    setAvatarUrl(sharedProfile?.profileImageUrl || user?.image_url || '');
    setPhone(sharedProfile?.phoneNumber || metadata?.phone || user?.phone || '');
    setNin(metadata?.nin || '');
    setNextOfKinName(metadata?.next_of_kin_name || '');
    setNextOfKinEmail(sharedProfile?.nextOfKinEmail || metadata?.next_of_kin_email || '');
    setNextOfKinPhone(sharedProfile?.nextOfKinPhone || metadata?.next_of_kin_phone || '');
  }, [sharedProfileResponse?.data, user?.email, user?.image_url, user?.phone, user?.user_metadata, clerkUser?.fullName]);

  const pickAvatarFromGallery = async () => {
    try {
      // Request permissions on iOS; on Android it's handled by the library
      await ImagePicker.requestMediaLibraryPermissionsAsync();
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset) return;
      setIsUploadingAvatar(true);
      const img: Img = {
        id: 'avatar',
        kind: 'file',
        uri: asset.uri,
        filename: (asset as any).fileName || null,
        base64: (asset as any).base64 || null,
      };
      const remoteUrl = await uploadLocalImage(img);
      setAvatarUrl(remoteUrl);
      Alert.alert('Avatar selected', 'Tap Save changes to update your profile.');
    } catch (e: any) {
      Alert.alert('Avatar selection failed', e?.message || 'Please try again');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center py-12">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="text-sm text-muted-foreground mt-4">Loading profile...</Text>
      </View>
    );
  }

  const sharedProfile = sharedProfileResponse?.data?.profile;
  const profileStatus = sharedProfileResponse?.data;

  const ProfileField = ({
    icon,
    label,
    value
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value?: string | null;
  }) => (
    <View className="mb-4">
      <View className="flex-row items-center mb-2">
        <Ionicons name={icon} size={16} color={colors.mutedForeground} />
        <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
          {label}
        </Text>
      </View>
      <View className="rounded-xl border border-border/90 px-4 py-3 bg-muted/20">
        <Text className="text-[15px] text-foreground">
          {value || 'Not provided'}
        </Text>
      </View>
    </View>
  );

  return (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      <View className="px-6 py-6">
        {/* Profile Header */}
        <View className="items-center mb-8">
          <View className="w-24 h-24 rounded-full bg-primary/10 items-center justify-center mb-3 overflow-hidden">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{ width: 96, height: 96, borderRadius: 48 }}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <Ionicons name="person" size={48} color={colors.primary} />
            )}
          </View>
          <TouchableOpacity
            onPress={pickAvatarFromGallery}
            disabled={isUploadingAvatar}
            className={`px-3 py-1.5 rounded-full border ${isUploadingAvatar ? 'bg-muted/40' : 'bg-muted/20'}`}
          >
            <View className="flex-row items-center">
              {isUploadingAvatar && <ActivityIndicator size="small" color={colors.primary} />}
              <Text className={`text-xs ml-2 ${isUploadingAvatar ? 'text-muted-foreground' : 'text-foreground'}`}>
                {isUploadingAvatar ? 'Uploading…' : 'Change avatar'}
              </Text>
            </View>
          </TouchableOpacity>
          <Text className="text-2xl font-semibold text-foreground mb-1">
            {displayName || user?.email?.split('@')[0] || 'User'}
          </Text>
          <Text className="text-sm text-muted-foreground">
            Member since {new Date(user?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
        </View>

        {/* Profile Fields */}
        <View className="mb-6">
          <Text className="text-lg font-semibold text-foreground mb-4">
            Account Information
          </Text>

          <ProfileField
            icon="mail-outline"
            label="Email Address"
            value={user?.email}
          />

          {profileStatus && !profileStatus.profileComplete && (
            <View className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
              <View className="flex-row items-start">
                <Ionicons name="warning-outline" size={18} color="#d97706" />
                <View className="ml-2 flex-1">
                  <Text className="text-sm font-semibold text-amber-600">Complete your shared profile</Text>
                  <Text className="mt-1 text-xs text-foreground/80">
                    Missing: {profileStatus.missingFields.join(', ')}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Editable Name */}
          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="person-outline" size={16} color={colors.mutedForeground} />
              <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                Name
              </Text>
            </View>
            <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10">
              <TextInput
                className="text-[15px] text-foreground"
                placeholder="Your name"
                placeholderTextColor={colors.mutedForeground}
                value={displayName}
                onChangeText={setDisplayName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Avatar note */}
          {!!avatarUrl && (
            <View className="mb-4">
              <View className="flex-row items-center mb-2">
                <Ionicons name="image-outline" size={16} color={colors.mutedForeground} />
                <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                  Avatar
                </Text>
              </View>
              <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10">
                <Text className="text-[13px] text-muted-foreground">
                  Image stored securely. You can change it anytime.
                </Text>
              </View>
            </View>
          )}

          {/* Save button */}
          <TouchableOpacity
            disabled={isSaving}
            onPress={async () => {
              try {
                const metadata = user?.user_metadata as any;
                const normalizedDisplayName = displayName.trim();
                const normalizedPhone = phone.trim();
                const normalizedNin = nin.replace(/\D/g, '').slice(0, 11);
                const normalizedNextOfKinName = nextOfKinName.trim();
                const normalizedNextOfKinEmail = nextOfKinEmail.trim().toLowerCase();
                const normalizedNextOfKinPhone = nextOfKinPhone.replace(/[^0-9+]/g, '');
                const sharedPayload: Record<string, string | null> = {};
                const metadataChanged =
                  normalizedDisplayName !== (metadata?.display_name || metadata?.full_name || clerkUser?.fullName || '') ||
                  normalizedPhone !== (metadata?.phone || user?.phone || '') ||
                  normalizedNin !== (metadata?.nin || '') ||
                  normalizedNextOfKinName !== (metadata?.next_of_kin_name || '') ||
                  normalizedNextOfKinEmail !== (metadata?.next_of_kin_email || '') ||
                  normalizedNextOfKinPhone !== (metadata?.next_of_kin_phone || '');

                if (avatarUrl.trim() !== (sharedProfile?.profileImageUrl || '')) {
                  sharedPayload.profileImageUrl = avatarUrl.trim() || null;
                }
                if (normalizedPhone !== (sharedProfile?.phoneNumber || '')) {
                  sharedPayload.phoneNumber = normalizedPhone || null;
                }
                if (normalizedNextOfKinEmail !== (sharedProfile?.nextOfKinEmail || '')) {
                  sharedPayload.nextOfKinEmail = normalizedNextOfKinEmail || null;
                }
                if (normalizedNextOfKinPhone !== (sharedProfile?.nextOfKinPhone || '')) {
                  sharedPayload.nextOfKinPhone = normalizedNextOfKinPhone || null;
                }

                if (Object.keys(sharedPayload).length === 0 && !metadataChanged) {
                  Alert.alert('Nothing to update', 'Your profile is already up to date.');
                  return;
                }

                // NIN validation if provided
                if (normalizedNin.length > 0 && normalizedNin.length !== 11) {
                  Alert.alert('Invalid NIN', 'NIN must be exactly 11 digits');
                  return;
                }

                if (!normalizedPhone) {
                  Alert.alert('Phone required', 'Phone number is required for your shared account profile.');
                  return;
                }

                if (!PHONE_PATTERN.test(normalizedPhone)) {
                  Alert.alert('Invalid phone', 'Enter a valid phone number using 7 to 20 digits or symbols.');
                  return;
                }

                if (!normalizedNextOfKinEmail) {
                  Alert.alert('Next of kin email required', 'Add a next of kin email to match the shared web and mobile profile.');
                  return;
                }

                if (!EMAIL_PATTERN.test(normalizedNextOfKinEmail)) {
                  Alert.alert('Invalid next of kin email', 'Enter a valid next of kin email address.');
                  return;
                }

                if (!normalizedNextOfKinPhone) {
                  Alert.alert('Next of kin phone required', 'Add a next of kin phone number to complete your shared profile.');
                  return;
                }

                if (!PHONE_PATTERN.test(normalizedNextOfKinPhone)) {
                  Alert.alert('Invalid next of kin phone', 'Enter a valid phone number using 7 to 20 digits or symbols.');
                  return;
                }

                // 1) Keep Clerk metadata in sync for mobile-only fields and display name.
                if (metadataChanged && clerkUser) {
                  const { firstName, lastName } = splitDisplayName(normalizedDisplayName);
                  await clerkUser.update({
                    firstName,
                    lastName,
                    unsafeMetadata: {
                      ...(clerkUser.unsafeMetadata ?? {}),
                      display_name: normalizedDisplayName || null,
                      phone: normalizedPhone || null,
                      nin: normalizedNin || null,
                      next_of_kin_name: normalizedNextOfKinName || null,
                      next_of_kin_email: normalizedNextOfKinEmail || null,
                      next_of_kin_phone: normalizedNextOfKinPhone || null,
                    },
                  });
                }

                // 2) Update the shared web/mobile profile contract.
                if (Object.keys(sharedPayload).length > 0) {
                  const res = await updateSharedProfile(sharedPayload);
                  if (res?.error) {
                    const err = res.error as any;
                    const msg = typeof err === 'string' ? err : (Array.isArray(err) ? 'Please try again' : (err?.message || 'Please try again'));
                    const fieldErrors = err?.details;
                    const detailMessage =
                      fieldErrors && typeof fieldErrors === 'object'
                        ? Object.values(fieldErrors).filter(Boolean).join('\n')
                        : '';
                    Alert.alert('Profile update failed', detailMessage || msg);
                    return;
                  }
                }

                Alert.alert('Profile updated', 'Your changes have been saved successfully.');
              } catch (e: any) {
                Alert.alert('Update failed', e?.message || 'Please try again');
              }
            }}
            className={`mt-1 rounded-xl px-4 py-3 ${isSaving ? 'bg-primary/50' : 'bg-primary'}`}
          >
            <View className="flex-row items-center justify-center">
              {isSaving && <ActivityIndicator size="small" color="#fff" />}
              <Text className={`text-white font-medium ${isSaving ? 'ml-2' : ''}`}>
                {isSaving ? 'Saving...' : 'Save changes'}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Editable Phone */}
          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="call-outline" size={16} color={colors.mutedForeground} />
              <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                Phone Number
              </Text>
            </View>
            <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10">
              <TextInput
                className="text-[15px] text-foreground"
                placeholder="e.g. +2348000000000"
                placeholderTextColor={colors.mutedForeground}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* NIN Field */}
          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="card-outline" size={16} color={colors.mutedForeground} />
              <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                NIN (National ID)
              </Text>
              <View className="ml-2 px-2 py-0.5 rounded-full bg-muted/50">
                <Text className="text-[9px] text-muted-foreground">Optional</Text>
              </View>
            </View>
            <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10 flex-row items-center">
              <TextInput
                className="flex-1 text-[15px] text-foreground"
                placeholder="Enter your 11-digit NIN"
                placeholderTextColor={colors.mutedForeground}
                value={nin}
                onChangeText={(text) => setNin(text.replace(/\D/g, '').slice(0, 11))}
                keyboardType="number-pad"
                maxLength={11}
              />
              {nin.length > 0 && (
                <Text className={`text-xs ${nin.length === 11 ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                  {nin.length}/11
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Next of Kin Section */}
        <View className="mb-6">
          <View className="flex-row items-center mb-4">
            <Ionicons name="people-outline" size={18} color={colors.primary} />
            <Text className="text-lg font-semibold text-foreground ml-2">
              Next of Kin
            </Text>
            <View className="ml-2 px-2 py-0.5 rounded-full bg-muted/50">
              <Text className="text-[9px] text-muted-foreground">Optional</Text>
            </View>
          </View>
          <Text className="text-xs text-muted-foreground mb-4">
            Emergency contact for account recovery and verification
          </Text>

          {/* Next of Kin Name */}
          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="person-outline" size={16} color={colors.mutedForeground} />
              <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                Next of Kin Name
              </Text>
              <View className="ml-2 px-2 py-0.5 rounded-full bg-muted/50">
                <Text className="text-[9px] text-muted-foreground">Mobile only</Text>
              </View>
            </View>
            <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10">
              <TextInput
                className="text-[15px] text-foreground"
                placeholder="Full name of next of kin"
                placeholderTextColor={colors.mutedForeground}
                value={nextOfKinName}
                onChangeText={setNextOfKinName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Next of Kin Email */}
          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="mail-outline" size={16} color={colors.mutedForeground} />
              <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                Next of Kin Email
              </Text>
              <View className="ml-2 px-2 py-0.5 rounded-full bg-primary/10">
                <Text className="text-[9px] text-primary">Required</Text>
              </View>
            </View>
            <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10">
              <TextInput
                className="text-[15px] text-foreground"
                placeholder="nextofkin@example.com"
                placeholderTextColor={colors.mutedForeground}
                value={nextOfKinEmail}
                onChangeText={setNextOfKinEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Next of Kin Phone */}
          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="call-outline" size={16} color={colors.mutedForeground} />
              <Text className="text-xs uppercase tracking-[1px] text-muted-foreground ml-2">
                Next of Kin Phone
              </Text>
              <View className="ml-2 px-2 py-0.5 rounded-full bg-primary/10">
                <Text className="text-[9px] text-primary">Required</Text>
              </View>
            </View>
            <View className="rounded-xl border border-border/90 px-4 py-2 bg-muted/10">
              <TextInput
                className="text-[15px] text-foreground"
                placeholder="Phone number"
                placeholderTextColor={colors.mutedForeground}
                value={nextOfKinPhone}
                onChangeText={(text) => setNextOfKinPhone(text.replace(/[^0-9+\-\s]/g, ''))}
                keyboardType="phone-pad"
              />
            </View>
          </View>
        </View>

        {/* Account Details */}
        <View className="rounded-2xl bg-muted/30 px-4 py-4 mb-4">
          <Text className="text-xs uppercase tracking-[1.5px] text-muted-foreground mb-3">
            Account Details
          </Text>
          <View className="space-y-2">
            <View className="flex-row justify-between py-2">
              <Text className="text-sm text-muted-foreground">User ID</Text>
              <Text className="text-sm font-medium text-foreground">
                {user?.id?.substring(0, 8)}...
              </Text>
            </View>
            <View className="border-t border-border/30" />
            <View className="flex-row justify-between py-2">
              <Text className="text-sm text-muted-foreground">Email Verified</Text>
              <View className="flex-row items-center">
                <Ionicons
                  name={user?.email_confirmed_at ? "checkmark-circle" : "close-circle"}
                  size={16}
                  color={user?.email_confirmed_at ? "#4ade80" : colors.mutedForeground}
                />
                <Text className={`text-sm font-medium ml-1 ${user?.email_confirmed_at ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                  {user?.email_confirmed_at ? 'Yes' : 'No'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Info Note */}
        <View className="rounded-xl bg-blue-500/10 border border-blue-500/20 px-4 py-3 flex-row">
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text className="text-xs text-foreground/80 ml-2 flex-1">
            Shared account fields now follow the same backend contract as the web app. NIN and next of kin name stay mobile-specific for now.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

export default ProfileView;
