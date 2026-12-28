import { describe, expect, test } from 'vitest'
import { NotAFeedError, parseFeed, plainText } from './parseFeed.ts'

const rss = (items: string) =>
  `<?xml version="1.0"?><rss version="2.0"><channel>${items}</channel></rss>`

describe('the shapes each paper really uses', () => {
  test('VnExpress: picture and link inside the description, broken </br>', () => {
    const [entry] = parseFeed(
      rss(`<item><title>Nổ lớn</title>
        <description><![CDATA[<a href="https://vnexpress.net/no.html"><img src="https://i1.example.net/a.jpg?w=1200&h=0"></a></br>Một người bị thương.]]></description>
        <pubDate>Mon, 28 Dec 2026 13:49:20 +0700</pubDate><link>https://vnexpress.net/no.html</link>
        <enclosure type="image/jpeg" url="https://i1.example.net/a.jpg?w=1200&amp;h=0"/></item>`),
    )
    expect(entry).toEqual({
      title: 'Nổ lớn',
      url: 'https://vnexpress.net/no.html',
      description: 'Một người bị thương.',
      publishedAt: new Date('2026-12-28T06:49:20Z'),
      imageUrl: 'https://i1.example.net/a.jpg?w=1200&h=0',
    })
  })

  test('Thanh Niên: two-digit year, entities inside CDATA', () => {
    const [entry] = parseFeed(
      rss(`<item><title><![CDATA[Hưng Y&ecirc;n &#039;nợ khủng&#039;]]></title>
        <link>https://thanhnien.vn/x.htm</link>
        <description><![CDATA[<a href="https://thanhnien.vn/x.htm"><img src="https://img.example.vn/a.png"></a> Sở X&acirc;y dựng]]></description>
        <pubDate>Mon, 28 Dec 26 14:48:00 +0700</pubDate></item>`),
    )
    expect(entry).toMatchObject({
      title: "Hưng Yên 'nợ khủng'",
      description: 'Sở Xây dựng',
      publishedAt: new Date('2026-12-28T07:48:00Z'),
      imageUrl: 'https://img.example.vn/a.png',
    })
  })

  test('Android Authority: media:content; Google Blog: escaped description', () => {
    const [entry] = parseFeed(
      rss(`<item><title>Android 17</title><link>https://blog.example/a</link>
        <media:content url="https://img.example/a.webp" medium="image"/>
        <description>&lt;img src="https://img.example/b.webp"&gt;Custom hues.</description>
        <pubDate>Tue, 01 Dec 2026 19:00:00 +0000</pubDate></item>`),
    )
    expect(entry).toMatchObject({
      description: 'Custom hues.',
      imageUrl: 'https://img.example/a.webp',
    })
  })

  test('Android Developers: Atom, dated by publication rather than last edit', () => {
    const [entry] = parseFeed(
      `<feed xmlns="http://www.w3.org/2005/Atom"><entry>
        <title type="html"><![CDATA[Android XR apps]]></title>
        <link rel="self" href="https://developer.example/self"/>
        <link href="https://developer.example/xr"/>
        <updated>2026-12-17T22:08:01.257Z</updated>
        <summary type="html"><![CDATA[Over 200 apps.]]></summary>
        <published>2026-12-17T00:00:00.000Z</published></entry></feed>`,
    )
    expect(entry).toEqual({
      title: 'Android XR apps',
      url: 'https://developer.example/xr',
      description: 'Over 200 apps.',
      publishedAt: new Date('2026-12-17T00:00:00Z'),
    })
  })
})

test('leaves out entries that cannot be shown or opened', () => {
  const date = '<pubDate>Mon, 28 Dec 2026 13:49:20 +0700</pubDate>'
  const items = [
    `<item><title></title><link>https://a.example/1</link>${date}</item>`,
    `<item><title>Bad link</title><link>javascript:alert(1)</link>${date}</item>`,
    `<item><title>No date</title><link>https://a.example/2</link></item>`,
    `<item><title>2026</title><link>https://a.example/3</link>${date}</item>`,
  ]
  expect(parseFeed(rss(items.join(''))).map(({ title }) => title)).toEqual(['2026'])
})

test('an empty feed is empty, an error page is an error', () => {
  expect(parseFeed(rss('<title>x</title>'))).toEqual([])
  expect(() => parseFeed('<html><body>404</body></html>')).toThrow(NotAFeedError)
})

test('plainText shows an escaped tag as text instead of dropping it', () => {
  expect(plainText('Dùng &lt;div&gt; <b>đậm</b> .')).toBe('Dùng <div> đậm.')
})
