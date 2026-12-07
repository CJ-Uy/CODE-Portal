"use client"

import { useActionState, useRef, useState } from "react"
import { Check, Pencil, X } from "lucide-react"
import { Button } from "@/components/codeponents/button"
import { Checkbox } from "@/components/codeponents/checkbox"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet, FieldLegend } from "@/components/codeponents/field"
import { Input } from "@/components/codeponents/input"
import { updateProfileAction, type UpdateProfileResult } from "./actions"

const BIRTHDAY = new Intl.DateTimeFormat("en", { timeZone: "UTC", month: "long", day: "numeric" })

export type ProfileFormValues = {
  fullName: string
  nickname: string
  pronouns: string
  batch: string
  birthday: string
  birthdayPublic: boolean
}

export function EditProfileForm({ values }: { values: ProfileFormValues }) {
  const [editing, setEditing] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const [state, formAction, pending] = useActionState<UpdateProfileResult | null, FormData>(
    async (prev, formData) => {
      const result = await updateProfileAction(prev, formData)
      if (result.ok) setEditing(false)
      return result
    },
    null,
  )

  function cancel() {
    formRef.current?.reset()
    setEditing(false)
  }

  return (
    <form ref={formRef} action={formAction} className="grid min-w-0 gap-5">
      {editing ? (
        <FieldSet disabled={pending} className="gap-4">
          <FieldLegend>Profile information</FieldLegend>
          <FieldGroup className="sm:grid-cols-2">
            <ProfileField id="fullName" label="Full name" name="fullName" defaultValue={values.fullName} />
            <ProfileField id="nickname" label="Nickname" name="nickname" defaultValue={values.nickname} />
            <ProfileField id="pronouns" label="Pronouns" name="pronouns" defaultValue={values.pronouns} />
            <ProfileField id="batch" label="Batch" name="batch" defaultValue={values.batch} />
            <ProfileField id="birthday" label="Birthday" name="birthday" type="date" defaultValue={values.birthday} />
          </FieldGroup>

          <Field orientation="responsive" className="rounded-xl border border-code-line/30 p-4">
            <div className="grid gap-1">
              <FieldLabel htmlFor="birthdayPublic">Show my birthday</FieldLabel>
              <FieldDescription>Adds a Birthday event to the org calendar each year.</FieldDescription>
            </div>
            <Checkbox
              id="birthdayPublic"
              defaultChecked={values.birthdayPublic}
              name="birthdayPublic"
              className="size-5 justify-self-start sm:justify-self-end"
            />
          </Field>
        </FieldSet>
      ) : (
        <div className="grid gap-4">
          <dl className="grid grid-cols-1 gap-0 sm:grid-cols-2">
            <Detail label="Full name" value={values.fullName} />
            <Detail label="Nickname" value={values.nickname} />
            <Detail label="Pronouns" value={values.pronouns} />
            <Detail label="Batch" value={values.batch} />
            <Detail
              label="Birthday"
              value={
                values.birthday
                  ? `${BIRTHDAY.format(new Date(`${values.birthday}T00:00:00Z`))}${values.birthdayPublic ? ", on the calendar" : ", hidden"}`
                  : ""
              }
            />
          </dl>
          <Button type="button" variant="outline" size="sm" className="min-h-11 w-fit" onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" />
            Edit details
          </Button>
        </div>
      )}

      <FieldError role={state && !state.ok ? "alert" : undefined}>{state && !state.ok ? state.error : ""}</FieldError>
      {state?.ok && !editing ? (
        <p role="status" className="flex items-center gap-2 text-sm text-code-positive">
          <Check aria-hidden="true" className="size-4" />
          Profile saved.
        </p>
      ) : null}

      {editing ? (
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" variant="ghost" onClick={cancel} disabled={pending}>
            <X aria-hidden="true" />
            Cancel
          </Button>
        </div>
      ) : null}
    </form>
  )
}

function ProfileField({
  id,
  label,
  name,
  defaultValue,
  type = "text",
}: {
  id: string
  label: string
  name: string
  defaultValue: string
  type?: string
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id} className="text-sm font-semibold text-code-ink">{label}</FieldLabel>
      <Input id={id} defaultValue={defaultValue} name={name} type={type} className="h-11 text-base" />
    </Field>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-b border-code-line/40 py-4 last:border-b-0 sm:[&:nth-child(n+3)]:border-b-0">
      <dt className="text-sm font-semibold text-code-ink">{label}</dt>
      <dd className={value ? "mt-1 [overflow-wrap:anywhere] text-base leading-6 text-code-ink" : "mt-1 text-base leading-6 text-code-muted"}>
        {value || "Not set"}
      </dd>
    </div>
  )
}
