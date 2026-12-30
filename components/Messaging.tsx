'use client'
import { useState } from 'react'
import { Check, Copy, MessageCircle } from 'lucide-react'
import type { Alerts, BookingAlert, PublicBooking } from '@/lib/model'
import { examples, templateValues, previewText } from '@/lib/alert-text'

export type Messaging = { ready: boolean; enabled: boolean; owner: string; tamil: boolean }

function description(a?: BookingAlert) {
  if (!a) return 'No automatic message'
  if (a.state === 'accepted') return 'Accepted by WhatsApp'
  if (a.state === 'failed') return 'Rejected' + (a.errorCode ? ' · Meta error ' + a.errorCode : '')
  if (a.state === 'unknown' || Date.now() - a.queuedAt > 10 * 60000)
    return 'Unverified. Check WhatsApp before contacting them.'
  return a.state === 'queued' ? 'Queued' : 'Sending…'
}

export function AlertStatus({ booking: b }: { booking: PublicBooking & { alerts?: Alerts } }) {
  const confirmation = b.alerts?.customer
  const manual =
    b.whatsappConsent && b.status === 'confirmed' && (!confirmation || confirmation.state === 'failed')
  return (
    <div className="alertStatus">
      <div>Owner alert · {description(b.alerts?.owner)}</div>
      <div>
        Customer ·{' '}
        {!b.whatsappConsent
          ? 'No WhatsApp permission'
          : b.status === 'requested' || b.status === 'pending'
            ? 'Opted in, awaiting confirmation'
            : description(confirmation)}
      </div>
      {manual && (
        <>
          <a
            className="line"
            target="_blank"
            rel="noreferrer"
            href={
              'https://wa.me/91' +
              b.phone +
              '?text=' +
              encodeURIComponent(
                previewText(
                  b.lang === 'ta' ? examples.tamil : examples.customer,
                  templateValues(b, false),
                ),
              )
            }
          >
            <MessageCircle size={17} /> Open confirmation in WhatsApp
          </a>
          <div>Review the message and tap Send in WhatsApp.</div>
        </>
      )}
    </div>
  )
}

function Template({
  title,
  name,
  body,
  values,
}: {
  title: string
  name: string
  body: string
  values: string[]
}) {
  const [copied, setCopied] = useState(false)
  return (
    <article>
      <h3>{title}</h3>
      <p>{previewText(body, values)}</p>
      <details>
        <summary>Template for Meta approval</summary>
        <code>{name}</code>
        <p>{body}</p>
        <button
          className="line"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(body)
              setCopied(true)
            } catch {
              window.prompt('Copy this template', body)
            }
          }}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? 'Copied' : 'Copy template'}
        </button>
      </details>
    </article>
  )
}

export function MessagingPanel({ config }: { config: Messaging }) {
  const [ta, tamil] = useState(false)
  const sample = { ref: 'RBW-DEMO', items: ['Bridal makeup'], date: '2027-01-14', time: '10:30' }
  return (
    <section className="messaging">
      <small className="kicker">
        {config.enabled
          ? 'Automatic sending enabled'
          : config.ready
            ? 'Sending paused'
            : 'Setup required'}
      </small>
      <h2>WhatsApp alerts</h2>
      <p>
        Owner · +{config.owner.slice(0, 2)} {config.owner.slice(2)}
      </p>
      <p>
        {config.enabled
          ? 'Check each appointment for the submission status. WhatsApp acceptance does not guarantee delivery.'
          : 'Automatic messages are off. You can still confirm visits in Appointments. For customers who opt in, open their confirmed visit to send the message manually.'}
      </p>
      <h3>Sample messages</h3>
      <div className="alertExamples">
        <Template
          title="New request → owner"
          name="rbw_new_booking"
          body={examples.owner}
          values={templateValues(sample, true)}
        />
        <div>
          <Template
            title="Confirmed → customer"
            name="rbw_appointment_confirmed"
            body={ta ? examples.tamil : examples.customer}
            values={templateValues({ ...sample, items: ta ? ['மணமகள் மேக்கப்'] : sample.items }, false)}
          />
          <button className="chip" onClick={() => tamil(!ta)}>
            {ta ? 'English sample' : 'தமிழ் மாதிரி'}
          </button>
        </div>
      </div>
      <details open={!config.enabled}>
        <summary>Connect a WhatsApp Business sender</summary>
        <ol>
          <li>
            Set up a{' '}
            <a
              className="line"
              href="https://developers.facebook.com/documentation/business-messaging/whatsapp/overview"
              target="_blank"
              rel="noreferrer"
            >
              Meta Cloud API sender
            </a>
            . Use a sender distinct from the owner’s alert number.
          </li>
          <li>
            Submit the two templates above in{' '}
            <a
              className="line"
              href="https://business.facebook.com/wa/manage/message-templates/"
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp Manager
            </a>{' '}
            in English (US). Use numbered body parameters. Wait for approval.
          </li>
          <li>
            In Vercel production secrets set <code>WHATSAPP_PHONE_NUMBER_ID</code> and{' '}
            <code>WHATSAPP_ACCESS_TOKEN</code>. Use a token with WhatsApp messaging permission. Never
            share it in chat.
          </li>
          <li>
            After approving Meta’s messaging costs, set <code>WHATSAPP_ENABLED</code> to{' '}
            <code>true</code> and redeploy. To use Tamil confirmations, approve the Tamil translation and
            set <code>WHATSAPP_TAMIL_ENABLED</code> to <code>true</code>.
          </li>
        </ol>
      </details>
    </section>
  )
}
