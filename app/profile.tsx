import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useUser } from '@clerk/expo';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Camera, IdCard, Mail, Phone, User, Users } from 'lucide-react-native';
import { Avatar, Banner, Button, Input, ScrollBody, Skeleton, Text } from '@/components/ui';
import { uploadLocalImage } from '@/components/item/register/storage';
import { useSession } from '@/contexts/session-context';
import { useGetSharedProfile, useUpdateSharedProfile } from '@/services/api-hooks';
import { useThemedColors } from '@/hooks/useThemedColors';

const PHONE_PATTERN = /^[0-9+()\-\s]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = 'displayName' | 'phone' | 'nin' | 'nextOfKinEmail' | 'nextOfKinPhone';

function splitDisplayName(displayName: string) {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') };
}

export default function ProfileScreen() {
  const { colors } = useThemedColors();
  const { user } = useSession();
  const { user: clerkUser } = useUser();
  const profileQuery = useGetSharedProfile();
  const updateProfile = useUpdateSharedProfile();
  const shared = profileQuery.data?.data?.profile;
  const status = profileQuery.data?.data;

  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [nin, setNin] = useState('');
  const [nextOfKinName, setNextOfKinName] = useState('');
  const [nextOfKinEmail, setNextOfKinEmail] = useState('');
  const [nextOfKinPhone, setNextOfKinPhone] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const metadata = user?.user_metadata as any;
    setDisplayName(metadata?.display_name || metadata?.full_name || clerkUser?.fullName || shared?.name || '');
    setAvatarUrl(shared?.profileImageUrl || user?.image_url || '');
    setPhone(shared?.phoneNumber || metadata?.phone || user?.phone || '');
    setNin(metadata?.nin || '');
    setNextOfKinName(metadata?.next_of_kin_name || '');
    setNextOfKinEmail(shared?.nextOfKinEmail || metadata?.next_of_kin_email || '');
    setNextOfKinPhone(shared?.nextOfKinPhone || metadata?.next_of_kin_phone || '');
  }, [shared, user, clerkUser?.fullName]);

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      base64: true,
    });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset) return;
    try {
      setUploadingAvatar(true);
      const url = await uploadLocalImage({
        id: 'avatar',
        kind: 'file',
        uri: asset.uri,
        filename: asset.fileName ?? null,
        base64: asset.base64 ?? null,
      });
      setAvatarUrl(url);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't upload that photo.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const save = async () => {
    setFormError(null);
    const metadata = user?.user_metadata as any;
    const next = {
      displayName: displayName.trim(),
      phone: phone.trim(),
      nin: nin.replace(/\D/g, '').slice(0, 11),
      nextOfKinName: nextOfKinName.trim(),
      nextOfKinEmail: nextOfKinEmail.trim().toLowerCase(),
      nextOfKinPhone: nextOfKinPhone.replace(/[^0-9+]/g, ''),
    };

    // The shared web profile requires phone and next-of-kin contact details.
    const fieldErrors: Partial<Record<Field, string>> = {};
    if (next.displayName.length < 2) fieldErrors.displayName = 'Enter your name.';
    if (!next.phone) fieldErrors.phone = 'Your phone number is required.';
    else if (!PHONE_PATTERN.test(next.phone)) fieldErrors.phone = 'Use 7 to 20 digits.';
    if (next.nin && next.nin.length !== 11) fieldErrors.nin = 'A NIN is exactly 11 digits.';
    if (!next.nextOfKinEmail) fieldErrors.nextOfKinEmail = 'Add an email for your next of kin.';
    else if (!EMAIL_PATTERN.test(next.nextOfKinEmail)) fieldErrors.nextOfKinEmail = 'Enter a valid email address.';
    if (!next.nextOfKinPhone) fieldErrors.nextOfKinPhone = 'Add a phone number for your next of kin.';
    else if (!PHONE_PATTERN.test(next.nextOfKinPhone)) fieldErrors.nextOfKinPhone = 'Use 7 to 20 digits.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }

    const sharedPayload: Record<string, string | null> = {};
    if (avatarUrl.trim() !== (shared?.profileImageUrl || '')) sharedPayload.profileImageUrl = avatarUrl.trim() || null;
    if (next.phone !== (shared?.phoneNumber || '')) sharedPayload.phoneNumber = next.phone;
    if (next.nextOfKinEmail !== (shared?.nextOfKinEmail || '')) sharedPayload.nextOfKinEmail = next.nextOfKinEmail;
    if (next.nextOfKinPhone !== (shared?.nextOfKinPhone || '')) sharedPayload.nextOfKinPhone = next.nextOfKinPhone;

    const metadataChanged =
      next.displayName !== (metadata?.display_name || metadata?.full_name || clerkUser?.fullName || '') ||
      next.phone !== (metadata?.phone || '') ||
      next.nin !== (metadata?.nin || '') ||
      next.nextOfKinName !== (metadata?.next_of_kin_name || '') ||
      next.nextOfKinEmail !== (metadata?.next_of_kin_email || '') ||
      next.nextOfKinPhone !== (metadata?.next_of_kin_phone || '');

    if (!metadataChanged && Object.keys(sharedPayload).length === 0) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      if (metadataChanged && clerkUser) {
        const { firstName, lastName } = splitDisplayName(next.displayName);
        await clerkUser.update({
          firstName,
          lastName,
          unsafeMetadata: {
            ...(clerkUser.unsafeMetadata ?? {}),
            display_name: next.displayName || null,
            phone: next.phone || null,
            nin: next.nin || null,
            next_of_kin_name: next.nextOfKinName || null,
            next_of_kin_email: next.nextOfKinEmail || null,
            next_of_kin_phone: next.nextOfKinPhone || null,
          },
        });
      }
      if (Object.keys(sharedPayload).length) {
        const result = await updateProfile.mutateAsync(sharedPayload);
        if (result?.error) {
          const error = result.error as any;
          const details = error?.details && typeof error.details === 'object' ? Object.values(error.details).filter(Boolean).join(' ') : '';
          throw new Error(details || (typeof error === 'string' ? error : error?.message) || "We couldn't save your profile.");
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.back();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const clear = (field: Field) => () => setErrors((prev) => ({ ...prev, [field]: undefined }));

  if (profileQuery.isLoading) {
    return (
      <ScrollBody>
        <View className="mt-6 items-center">
          <Skeleton width={88} height={88} radius={44} />
        </View>
        <Skeleton height={48} radius={12} className="mt-8" />
        <Skeleton height={48} radius={12} className="mt-4" />
      </ScrollBody>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <ScrollBody>
        <View className="mb-6 mt-4 items-center">
          <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={pickAvatar} disabled={uploadingAvatar}>
            <Avatar name={displayName} uri={avatarUrl} size={88} />
            <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-brand">
              {uploadingAvatar ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Camera size={15} color="#FFFFFF" />}
            </View>
          </Pressable>
          <Text variant="callout" tone="muted" className="mt-3" selectable>
            {shared?.email || user?.email}
          </Text>
        </View>

        {status && !status.profileComplete ? (
          <Banner
            tone="warning"
            className="mb-5"
            title="Finish your profile"
            message="Catcher needs a phone number and next-of-kin contact to reach someone if your property is stolen."
          />
        ) : null}

        <Text variant="title2" className="mb-3">
          You
        </Text>
        <Input label="Full name" icon={User} value={displayName} onChangeText={(v) => { setDisplayName(v); clear('displayName')(); }} error={errors.displayName} autoComplete="name" />
        <Input label="Email" icon={Mail} value={shared?.email || user?.email || ''} editable={false} hint="Your sign-in email can't be changed here." />
        <Input label="Phone number" icon={Phone} value={phone} onChangeText={(v) => { setPhone(v); clear('phone')(); }} keyboardType="phone-pad" textContentType="telephoneNumber" error={errors.phone} />
        <Input
          label="NIN (optional)"
          icon={IdCard}
          value={nin}
          onChangeText={(v) => { setNin(v.replace(/\D/g, '').slice(0, 11)); clear('nin')(); }}
          keyboardType="number-pad"
          placeholder="11 digits"
          error={errors.nin}
        />

        <Text variant="title2" className="mb-1 mt-4">
          Next of kin
        </Text>
        <Text variant="footnote" tone="muted" className="mb-3">
          Someone Catcher can contact about your property if you can't be reached.
        </Text>
        <Input label="Name" icon={Users} value={nextOfKinName} onChangeText={setNextOfKinName} />
        <Input label="Email" icon={Mail} value={nextOfKinEmail} onChangeText={(v) => { setNextOfKinEmail(v); clear('nextOfKinEmail')(); }} keyboardType="email-address" autoCapitalize="none" error={errors.nextOfKinEmail} />
        <Input label="Phone" icon={Phone} value={nextOfKinPhone} onChangeText={(v) => { setNextOfKinPhone(v); clear('nextOfKinPhone')(); }} keyboardType="phone-pad" error={errors.nextOfKinPhone} containerClassName="mb-6" />

        {formError ? <Banner tone="destructive" title="Profile not saved" message={formError} className="mb-4" /> : null}
        <Button label="Save profile" size="lg" fullWidth loading={saving} disabled={uploadingAvatar} onPress={save} />
      </ScrollBody>
    </KeyboardAvoidingView>
  );
}
